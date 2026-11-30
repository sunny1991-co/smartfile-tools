from pathlib import Path
import os, tempfile, threading, functools, http.server, random, re
from PIL import Image
from pypdf import PdfReader, PdfWriter
import zxingcpp
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
def site_headers(url_path, text):
    """Apply _headers like Cloudflare Pages: matching rules in order, '! Name' removes a header."""
    rules, current = [], None
    for line in text.splitlines():
        if not line.strip(): continue
        if not line.startswith(" "):
            current = (line.strip(), []); rules.append(current)
        elif current: current[1].append(line.strip())
    out = {}
    for pattern, lines in rules:
        if pattern == url_path or (pattern.endswith("*") and url_path.startswith(pattern[:-1])):
            for item in lines:
                if item.startswith("!"): out.pop(item[1:].strip().lower(), None)
                else:
                    name, value = item.split(":", 1); out[name.strip().lower()] = (name.strip(), value.strip())
    return list(out.values())
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def end_headers(self):
        for name, value in site_headers(self.path.split('?')[0], (ROOT/'site'/'_headers').read_text(encoding='utf-8')):
            self.send_header(name, value)
        super().end_headers()
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT/'site')))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
with tempfile.TemporaryDirectory() as td,sync_playwright() as p:
    d=Path(td); random.seed(17); fixture=d/'photo.png'
    Image.frombytes('RGB',(640,480),random.randbytes(640*480*3)).save(fixture)
    args={'headless':True}
    if os.getenv('CHROMIUM_PATH'): args['executable_path']=os.environ['CHROMIUM_PATH']
    browser=p.chromium.launch(**args)
    page=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True)
    errors=[]; external=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:external.append(r.url) if not r.url.startswith((base,'blob:','data:')) else None)
    def go(slug):
        page.goto(base+'/tools/'+slug+'/')
        page.locator('#fields input, #fields textarea').first.wait_for()
    def run():
        page.locator('button[type=submit]').click()
        expect(page.locator('#status')).to_have_text(re.compile(r'^Done'),timeout=30000)
        expect(page.locator('button[type=submit]')).to_be_enabled()
        assert page.locator('#status').inner_text().startswith('Done'),page.locator('#status').inner_text()
    def get(name):
        with page.expect_download() as event: page.locator('#result a').click()
        path=d/name;event.value.save_as(path);return path
    page.goto(base)
    assert page.locator('.tile').count()==57
    assert page.locator('.tile .tool-icon svg').count()==57
    assert page.locator('.tool-group').count()==4
    shapes=page.locator('.tile svg').evaluate_all("(xs)=>xs.map(x=>x.innerHTML)")
    assert len(set(shapes))==57
    assert page.locator('.category-nav a').count()==4
    page.locator('.category-nav a').first.click()
    assert page.evaluate("location.hash")=='#group-pdf'
    assert page.locator('#group-pdf .tile').count()==19
    search=page.locator('#tool-search')
    expect(search).to_be_visible()
    search.fill('merge pdf');assert page.locator('.tile:visible').count()==1
    assert page.locator('.tile:visible').get_attribute('href')=='/tools/merge-pdf/'
    search.fill('५० kb');hrefs=page.locator('.tile:visible').evaluate_all("(xs)=>xs.map(x=>x.getAttribute('href'))")
    assert '/tools/compress/' in hrefs and set(hrefs)<= {'/tools/compress/','/tools/compress-pdf/'},hrefs
    search.fill('photo se pdf');assert page.locator('.tile:visible').first.get_attribute('href')=='/tools/image-to-pdf/'
    search.fill('xyz-no-tool');assert page.locator('.tile:visible').count()==0
    expect(page.locator('#search-status')).to_contain_text('No tools found')
    page.locator('#clear-search').click();assert page.locator('.tile:visible').count()==57
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    for width in (320,390,768,1280):
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
    page.set_viewport_size({'width':390,'height':844})
    for kb in (20,50,100,200):
        go('compress');page.locator('#files').set_input_files(str(fixture));page.locator(f'[data-kb="{kb}"]').click();run()
        f=get(f'{kb}.jpg');assert f.stat().st_size<=kb*1024;Image.open(f).verify()
    print('PASS four compression presets')
    for slug,wh in [('resize',(200,150)),('signature',(300,100)),('passport',(413,531)),('crop',(150,120))]:
        go(slug);page.locator('#files').set_input_files(str(fixture));page.locator('#width').fill(str(wh[0]));page.locator('#height').fill(str(wh[1]));run()
        assert Image.open(get(slug+'.jpg')).size==wh
    go('resize');assert page.locator('.photo-tabs a').count()==8
    assert page.locator('.photo-tabs a[aria-current=page]').inner_text()=='Resolution'
    page.locator('#files').set_input_files(str(fixture));page.locator('[data-resolution="1280,720"]').click();run()
    assert Image.open(get('hd.jpg')).size==(1280,720)
    page.locator('.photo-tabs a[href="/tools/crop/"]').click();assert page.url.endswith('/tools/crop/')
    page.locator('#files').set_input_files(str(fixture));page.locator('[data-ratio="1:1"]').click()
    expect(page.locator('#width')).to_have_value('480');expect(page.locator('#x')).to_have_value('80');run()
    assert Image.open(get('square-crop.jpg')).size==(480,480)
    go('photo-studio');page.locator('#files').set_input_files(str(fixture));expect(page.locator('#preview')).to_be_visible()
    page.locator('#rotate').click();expect(page.locator('#preview-size')).to_have_text('480 × 640 px')
    page.locator('#undo').click();expect(page.locator('#preview-size')).to_have_text('640 × 480 px')
    page.locator('#redo').click();expect(page.locator('#preview-size')).to_have_text('480 × 640 px')
    page.locator('#crop').select_option('1:1');page.locator('#filter').select_option('gray');page.locator('#resolution').select_option('720');run()
    with Image.open(get('studio.jpg')) as edited:
        assert edited.size==(720,720)
        r,g,b=edited.convert('RGB').getpixel((200,200));assert max(r,g,b)-min(r,g,b)<=3
    page.locator('#reset').click();expect(page.locator('#preview-size')).to_have_text('640 × 480 px')
    assert page.locator('#files').evaluate('(x)=>x.files.length')==1
    print('PASS studio preview, rotate, undo/redo, crop, grayscale, resolution and retained photo')
    cut=d/'plain.png';im=Image.new('RGB',(100,100),'white');im.paste((210,20,30),(30,20,70,80));im.save(cut)
    scene=d/'scene.png';Image.new('RGB',(100,100),(0,100,230)).save(scene)
    go('background-changer');page.locator('#files').set_input_files(str(cut));page.locator('#background-mode').select_option('image');page.locator('#scene').set_input_files(str(scene));run()
    with Image.open(get('background.png')).convert('RGBA') as edited:
        assert edited.getpixel((5,5))==(0,100,230,255)
        assert edited.getpixel((50,50))==(210,20,30,255)
    page.locator('#background-mode').select_option('transparent');run()
    with Image.open(get('cutout.png')).convert('RGBA') as edited:assert edited.getpixel((5,5))[3]==0 and edited.getpixel((50,50))[3]==255
    page.locator('#subject-mode').select_option('transparent');page.locator('#files').set_input_files(str(d/'cutout.png'));page.locator('#background-mode').select_option('color');run()
    with Image.open(get('replaced.png')).convert('RGBA') as edited:assert edited.getpixel((5,5))==(240,245,255,255)
    print('PASS plain-background cutout, transparency and own-scene compositing pixel checks')
    # Exam checker: wrong input is reported, fixed output meets exact pixels and KB range.
    go('exam-photo');page.locator('#exam').select_option('ibps-signature')
    assert page.locator('#width').input_value()=='140' and page.locator('#max-kb').input_value()=='20'
    page.locator('#files').set_input_files(str(fixture));run()
    assert page.locator('#result li[data-ok=no]').count()>=2
    out=get('exam-sign.jpg');im=Image.open(out);kb=out.stat().st_size/1024
    assert im.format=='JPEG' and im.size==(140,60) and 10<=kb<=20,(im.format,im.size,kb)
    plain=d/'plain.png';Image.new('RGB',(900,700),'white').save(plain)
    go('exam-photo');page.locator('#exam').select_option('ssc-photo');page.locator('#files').set_input_files(str(plain));run()
    out=get('exam-photo.jpg');im=Image.open(out);im.load();kb=out.stat().st_size/1024
    assert im.size==(350,450) and 20<=kb<=50,(im.size,kb)
    assert page.locator('#result').inner_text().count('Blank metadata')==1
    go('exam-photo');page.locator('#exam').select_option('custom');page.locator('#width').fill('3000');page.locator('#height').fill('3000');page.locator('#min-kb').fill('1');page.locator('#max-kb').fill('2')
    page.locator('#files').set_input_files(str(fixture));page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_class('error',timeout=30000);assert page.locator('#result a').count()==0
    # Compress PDF: heavy scanned pages fit the KB target, page count and page size stay.
    scans=[Image.frombytes('RGB',(1700,2300),random.randbytes(1700*2300*3)) for _ in range(3)]
    heavy=d/'scans.pdf';scans[0].save(heavy,save_all=True,append_images=scans[1:],resolution=200,quality=95)
    assert heavy.stat().st_size>3*1024*1024
    go('compress-pdf');page.locator('#pdf-files').set_input_files(str(heavy));page.locator('[data-pdfkb="500"]').click()
    assert page.locator('#target-kb').input_value()=='500';run()
    out=get('small.pdf');r=PdfReader(out);src=PdfReader(heavy)
    assert out.stat().st_size<=500*1024,out.stat().st_size
    assert len(r.pages)==3 and [tuple(p.mediabox) for p in r.pages]==[tuple(p.mediabox) for p in src.pages]
    go('compress-pdf');page.locator('#pdf-files').set_input_files(str(heavy));page.locator('#target-kb').fill('20');page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_class('error',timeout=60000);assert page.locator('#result a').count()==0
    # ID card print: two copies of front+back at 85.6 x 54 mm (1011 x 638 px at 300 dpi) on A4.
    fr=d/'front.png';bk=d/'back.png';Image.new('RGB',(1600,1000),(30,90,160)).save(fr);Image.new('RGB',(1600,1000),(160,60,30)).save(bk)
    page.goto(base+'/tools/id-card/');page.locator('#front').wait_for();page.locator('#front').set_input_files(str(fr));page.locator('#back').set_input_files(str(bk));page.locator('#card-copies').select_option('2');run()
    out=get('id.pdf');r=PdfReader(out);assert len(r.pages)==1 and [round(float(v)) for v in r.pages[0].mediabox]==[0,0,595,842]
    sheet=r.pages[0].images[0].image.convert('L');assert sheet.size==(2480,3508)
    box=sheet.point(lambda v:255 if v<200 else 0).getbbox();w,h=box[2]-box[0],box[3]-box[1]
    assert abs(w-(2*1011+118))<=6 and abs(h-(2*638+150))<=6,(box,w,h)
    assert 'Actual size' in page.locator('#result').inner_text()
    # Excel to PDF: a 14-column, 151-row sheet with dates, rupee text and Hindi fits on 3 pages (5 at a fixed 10 pt).
    import zipfile
    def xlsx(path,rows):
        ns='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
        strings=[];cells=[]
        for ri,row in enumerate(rows,1):
            cs=[]
            for ci,v in enumerate(row):
                ref=chr(65+ci)+str(ri)
                if isinstance(v,tuple):cs.append(f'<c r="{ref}" s="1"><v>{v[0]}</v></c>')
                elif isinstance(v,(int,float)):cs.append(f'<c r="{ref}"><v>{v}</v></c>')
                else:strings.append(v);cs.append(f'<c r="{ref}" t="s"><v>{len(strings)-1}</v></c>')
            cells.append(f'<row r="{ri}">'+''.join(cs)+'</row>')
        with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
            z.writestr('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>')
            z.writestr('xl/workbook.xml',f'<workbook {ns}><sheets><sheet name="Fees" sheetId="1" r:id="rId1"/><sheet name="Hidden" sheetId="2" state="hidden" r:id="rId2"/></sheets></workbook>')
            z.writestr('xl/_rels/workbook.xml.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="x" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="x" Target="worksheets/sheet1.xml"/></Relationships>')
            z.writestr('xl/styles.xml','<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>')
            z.writestr('xl/sharedStrings.xml',f'<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+''.join(f'<si><t>{s}</t></si>' for s in strings)+'</sst>')
            z.writestr('xl/worksheets/sheet1.xml',f'<worksheet {ns}><sheetData>'+''.join(cells)+'</sheetData></worksheet>')
    head=['Roll No','Student name','Date','Class','Fee ₹','Paid','Due','Phone','City','विषय','Remarks','Status','Bank','Txn ID']
    data=[head]+[[1000+i,f'Student {i} Kumar',(45000+i,),'XII-A',12500.5,10000,2500.5,'9876543210','Lucknow','गणित','Paid by UPI ₹ in two parts','OK','SBI',f'TXN{i:08d}'] for i in range(150)]
    book=d/'fees.xlsx';xlsx(book,data)
    go('sheet-pdf');page.locator('#sheet-file').set_input_files(str(book))
    expect(page.locator('#sheet-name option')).to_have_count(2)
    run();out=get('sheet.pdf');r=PdfReader(out);text=page.locator('#result').inner_text()
    assert '151 rows × 14 columns → 3 pages' in text,text
    assert len(r.pages)==3 and {round(float(p.mediabox[2])) for p in r.pages}<={595,842},(len(r.pages),text)
    csv=d/'list.csv';csv.write_text('Name,Amount\n"Sharma, R",1200\nराम,₹ 50\n',encoding='utf-8')
    go('sheet-pdf');page.locator('#sheet-file').set_input_files(str(csv));run();get('csv.pdf')
    assert '3 rows × 2 columns → 1 page, portrait' in page.locator('#result').inner_text(),page.locator('#result').inner_text()
    # Unlock PDF: AES-256 (object streams), AES-128 and RC4 fixtures made with qpdf; owner password; restriction-only; errors.
    fx=ROOT/'tests'/'fixtures'
    for name,pw in (('locked-aes256','ABCD1990'),('locked-aes128','ABCD1990'),('locked-rc4','owner-secret'),('restricted-only','')):
        go('unlock-pdf');page.locator('#pdf-files').set_input_files(str(fx/(name+'.pdf')));page.locator('#pdf-password').fill(pw);run()
        out=get(name+'-open.pdf');r=PdfReader(out);assert not r.is_encrypted and len(r.pages)==3,name
        assert 'unlock test page 2' in r.pages[1].extract_text() and r.metadata.title=='Encrypted statement (test)',name
        # SHA-256 of the fixtures' embedded JPEG, read independently with qpdf/pikepdf when the fixtures were made.
        assert {__import__('hashlib').sha256(p['/Resources']['/XObject']['/Im0'].get_object()._data).hexdigest() for p in r.pages}=={'a52daa6a314bac39a78768e65f0c33cfcbe5aa5505ce672a8e39d010a78578b6'},name
    for name,pw,msg in (('locked-aes256','abcd1990','Wrong password'),('locked-rc4','','Wrong password')):
        go('unlock-pdf');page.locator('#pdf-files').set_input_files(str(fx/(name+'.pdf')));page.locator('#pdf-password').fill(pw);page.locator('button[type=submit]').click()
        expect(page.locator('#status')).to_have_class('error',timeout=30000);assert msg in page.locator('#status').inner_text() and page.locator('#result a').count()==0
    go('unlock-pdf');page.locator('#pdf-files').set_input_files(str(heavy));page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text('This PDF is not password protected.',timeout=30000)
    # Lock PDF: AES-256 (R6) round trip through our unlock tool, and through poppler when installed.
    plain=out
    go('lock-pdf');page.locator('#pdf-files').set_input_files(str(plain));page.locator('#pdf-password').fill('Ram@2026');page.locator('#pdf-password2').fill('Ram@2027');page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_class('error',timeout=30000);assert 'do not match' in page.locator('#status').inner_text()
    page.locator('#pdf-password2').fill('Ram@2026');page.locator('#lock-allow').select_option('no');run()
    locked=get('statement-locked.pdf');raw=locked.read_bytes()  # pypdf needs the cryptography package for AES, so read the dictionary directly
    encd=raw[raw.rfind(b'<<',0,raw.find(b'/Filter /Standard')):raw.find(b'/Filter /Standard')+400]
    assert re.search(rb'/V 5\b',encd) and re.search(rb'/R 6\b',encd) and b'/AESV3' in encd and b'/Encrypt' in raw[raw.rfind(b'trailer'):],encd
    assert int(re.search(rb'/P (-?\d+)',encd).group(1))&16==0
    assert b'unlock test page' not in raw and b'Encrypted statement' not in raw
    import shutil,subprocess
    if shutil.which('pdftotext'):
        assert 'unlock test page 2' in subprocess.run(['pdftotext','-upw','Ram@2026',str(locked),'-'],capture_output=True,text=True,check=True).stdout
        assert subprocess.run(['pdftotext','-upw','wrong',str(locked),'-'],capture_output=True).returncode!=0
        print('PASS poppler opens the locked PDF only with the password')
    go('unlock-pdf');page.locator('#pdf-files').set_input_files(str(locked));page.locator('#pdf-password').fill('Ram@2026');run()
    back=PdfReader(get('statement-back.pdf'));assert len(back.pages)==3 and 'unlock test page 2' in back.pages[1].extract_text() and back.metadata.title=='Encrypted statement (test)'
    go('lock-pdf');page.locator('#pdf-files').set_input_files(str(fx/'locked-aes128.pdf'));page.locator('#pdf-password').fill('abcd');page.locator('#pdf-password2').fill('abcd');page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_class('error',timeout=30000);assert 'already has a password' in page.locator('#status').inner_text()
    print('PASS lock PDF AES-256 round trip, permissions, mismatch and already-locked errors')
    # Typing test: English exact passage, Remington (Kruti Dev keys) shown in Hindi, mistakes counted once, paste blocked.
    go('typing-test');page.locator('#ty-mode').select_option('en');page.locator('#ty-passage').select_option('1')
    words=page.locator('#ty-text').inner_text().split();typed=words[:12];typed[3]='wrongword';del typed[7]
    page.locator('#ty-input').fill(' '.join(typed));expect(page.locator('#ty-timer')).to_contain_text('Time left');page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text(re.compile(r'^Done'));res=page.locator('#ty-result').inner_text()
    assert re.search(r'Words typed\s+11',res) and re.search(r'Correct words\s+10',res) and re.search(r'Mistakes[^\n]*\s+2',res),res
    assert page.locator('#ty-input').evaluate('e=>e.readOnly')
    page.locator('#ty-restart').click();assert page.locator('#ty-input').input_value()=='' and page.locator('#result').inner_text()==''
    page.locator('#ty-mode').select_option('hi-remington');page.locator('#ty-passage').select_option('0');page.locator('#ty-input').fill('fMftVy Hkkjr us')
    expect(page.locator('#ty-preview')).to_have_text('डिजिटल भारत ने');page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text(re.compile(r'^Done'));res=page.locator('#ty-result').inner_text();assert re.search(r'Correct words\s+3',res) and re.search(r'Mistakes[^\n]*\s+0',res),res
    page.locator('#ty-restart').click();assert page.locator('#ty-input').evaluate("e=>{const ev=new Event('paste',{cancelable:true});e.dispatchEvent(ev);return ev.defaultPrevented}")
    page.locator('[data-tymode=hi-unicode]').click();assert page.locator('#ty-mode').input_value()=='hi-unicode' and page.locator('[data-tymode=hi-unicode]').get_attribute('aria-pressed')=='true' and page.locator('[data-tymode=en]').get_attribute('aria-pressed')=='false'
    page.locator('#ty-input').fill('डिजिटल भारत');page.locator('button[type=submit]').click();expect(page.locator('#status')).to_have_text(re.compile(r'^Done'));assert re.search(r'Correct words\s+2',page.locator('#ty-result').inner_text())
    page.clock.install();page.reload();page.locator('#ty-input').wait_for();page.locator('#ty-minutes').select_option('1');page.locator('#ty-mode').select_option('en');page.locator('#ty-input').fill('Good typing')
    page.clock.run_for(61000);expect(page.locator('#ty-result')).to_be_visible();assert 'Time is up' in page.locator('#ty-timer').inner_text()
    print('PASS typing test scoring, Remington preview, restart, paste block and auto stop')
    # Resume and biodata maker: one A4 page PDF with photo, Hindi headings.
    for kind,lang in (('resume','en'),('biodata','hi')):
        go('resume-maker');page.locator('#rs-kind').select_option(kind);page.locator('#rs-lang').select_option(lang)
        page.locator('#rs-name').fill('राम कुमार Sharma');page.locator('#rs-post').fill('Data Entry Operator');page.locator('#rs-phone').fill('9876543210');page.locator('#rs-email').fill('ram@example.com')
        page.locator('#rs-dob').fill('15-08-2000');page.locator('#rs-father').fill('Shyam Kumar');page.locator('#rs-languages').fill('Hindi, English');page.locator('#rs-address').fill('Gali 4, Civil Lines, Lucknow, Uttar Pradesh 226001')
        page.locator('#rs-objective').fill('To work with honesty and grow with the organisation.');page.locator('#rs-education').fill('10th | UP Board | 2016 | 78%\n12th | UP Board | 2018 | 81%\nB.A. | Lucknow University | 2021 | 65%')
        page.locator('#rs-experience').fill('Computer operator, Sharma Traders, 2021 to 2024');page.locator('#rs-skills').fill('MS Office, Hindi typing 30 WPM, Tally');page.locator('#rs-place').fill('Lucknow')
        page.locator('#files').set_input_files(str(fixture));run()
        rp=PdfReader(get(f'{kind}.pdf'));assert len(rp.pages)==1 and [round(float(x)) for x in rp.pages[0].mediabox[2:]]==[595,842],kind
        im=rp.pages[0]['/Resources']['/XObject']['/Im0'].get_object();assert (im['/Width'],im['/Height'])==(1240,1754),kind
        assert page.locator('#result img.resume-preview').count()==1
    # Marriage biodata: one A4 PDF plus a JPG, in Hindi with a photo.
    for theme in ('maroon','simple'):
        go('marriage-biodata');page.locator('#bd-theme').select_option(theme);page.locator('#bd-lang').select_option('hi')
        for k,v in (('name','प्रिया शर्मा'),('dob','12-03-1998'),('tob','06:45 AM'),('pob','जयपुर'),('height','5 फुट 4 इंच'),('religion','हिंदू / ब्राह्मण'),('gotra','भारद्वाज'),('education','M.Sc. (Chemistry)'),('occupation','शिक्षिका, केंद्रीय विद्यालय'),('father','श्री रमेश शर्मा'),('mother','श्रीमती सुनीता शर्मा'),('siblings','1 भाई'),('phone','9876543210')):page.locator('#bd-'+k).fill(v)
        page.locator('#bd-address').fill('12, गांधी नगर, जयपुर');page.locator('#files').set_input_files(str(fixture));run()
        assert page.locator('#result a').count()==2 and page.locator('#result img.resume-preview').count()==1
        with page.expect_download() as event: page.locator('#result a').first.click()
        out=d/f'biodata-{theme}.pdf';event.value.save_as(out);bp=PdfReader(out);assert len(bp.pages)==1 and [round(float(x)) for x in bp.pages[0].mediabox[2:]]==[595,842]
        with page.expect_download() as event: page.locator('#result a').nth(1).click()
        out=d/f'biodata-{theme}.jpg';event.value.save_as(out);assert Image.open(out).size==(1240,1754)
    go('marriage-biodata');page.locator('#bd-top').select_option('custom');expect(page.locator('#bd-top-custom')).to_be_visible()
    page.locator('button[type=submit]').click();assert page.locator('#result a').count()==0
    print('PASS marriage biodata PDF and JPG with photo, designs and custom top line')
    # Land converter: state bigha values, sub units and custom bigha.
    go('land-converter');page.locator('#ld-state').select_option('up');page.locator('#ld-value').fill('1');page.locator('#ld-unit').select_option('bigha');run()
    rows=dict(page.locator('#land-result tr').evaluate_all("(rs)=>rs.map(r=>[r.cells[0].textContent,r.cells[1].textContent])"))
    assert rows['Square feet']=='27,000' and rows['Square yard (gaj)']=='3,000' and rows['Biswa']=='20' and rows['Biswansi']=='400',rows
    page.locator('#ld-state').select_option('bihar');assert page.locator('#ld-unit option[value=sub]').inner_text()=='Katha'
    page.locator('#ld-value').fill('2');page.locator('#ld-unit').select_option('acre');run()
    rows=dict(page.locator('#land-result tr').evaluate_all("(rs)=>rs.map(r=>[r.cells[0].textContent,r.cells[1].textContent])"))
    assert rows['Square feet']=='87,120' and rows['Hectare']=='0.809371',rows
    page.locator('#ld-state').select_option('custom');expect(page.locator('#ld-custom')).to_be_visible();page.locator('#ld-custom').fill('10000');page.locator('#ld-value').fill('1');page.locator('#ld-unit').select_option('bigha');run()
    assert 'In bigha: 1 Bigha, 0 Biswa, 0 Biswansi' in page.locator('#result').inner_text()
    page.goto(base+'/hi/tools/land-converter/');page.locator('#ld-value').wait_for();assert 'राजस्थान (पक्का बीघा)' in page.locator('#ld-state').inner_text()
    assert 'किस राज्य में 1 बीघा कितना' in page.locator('.info').inner_text()
    print('PASS land converter: state bigha, katha units, acre, custom bigha and Hindi table')
    # Application maker: Hindi and English letters, editable text and A4 PDF.
    go('application-maker');page.locator('#lt-kind').select_option('school-leave');page.locator('#lt-lang').select_option('hi');page.locator('#lt-gender').select_option('f')
    page.locator('#lt-name').fill('सीमा');page.locator('#lt-details').fill('कक्षा 8, रोल नंबर 12');page.locator('#lt-org').fill('राजकीय बालिका विद्यालय');page.locator('#lt-reason').fill('बुखार');page.locator('#lt-from').fill('01-12-2026');page.locator('#lt-to').fill('03-12-2026');run()
    letter=page.locator('#lt-out').input_value();assert letter.startswith('सेवा में,') and 'आपकी आज्ञाकारी शिष्या' in letter and 'की छात्रा' in letter and '01-12-2026 से 03-12-2026 तक' in letter,letter
    lp=PdfReader(get('application.pdf'));assert len(lp.pages)==1
    page.locator('#lt-out').fill('To,\nThe Manager\n\nEdited letter');page.get_by_role('button',name='New PDF with my edits').click();expect(page.locator('#status')).to_have_text('New PDF is ready.',timeout=30000);expect(page.locator('#result a')).to_have_count(1)
    go('application-maker');page.locator('#lt-kind').select_option('bank-atm');page.locator('#lt-lang').select_option('en');assert page.locator('#lt-details-label').inner_text()=='Account number'
    page.locator('#lt-name').fill('Ravi Kumar');page.locator('#lt-details').fill('1234567890');page.locator('#lt-org').fill('State Bank of India');page.locator('#lt-reason').fill('lost in the market on 28 November');run()
    letter=page.locator('#lt-out').input_value();assert 'The Branch Manager' in letter and 'account number 1234567890' in letter and 'Yours faithfully' in letter,letter
    print('PASS application maker Hindi and English letters, edit and PDF')
    # Voice typing: no speech API in headless Chromium shows the fallback; a fake API fills the box.
    go('hindi-voice-typing')
    if page.evaluate("!!(window.SpeechRecognition||window.webkitSpeechRecognition)")==False:assert page.locator('#vt-mic').is_disabled() and 'Chrome' in page.locator('#vt-state').inner_text()
    page.add_init_script("""window.webkitSpeechRecognition=class{constructor(){window.__rec=this;}start(){setTimeout(()=>{const r=[{0:{transcript:'नमस्ते दुनिया पूर्ण विराम'},isFinal:true}];this.onresult({resultIndex:0,results:r});},10);}stop(){this.onend&&this.onend();}};window.SpeechRecognition=window.webkitSpeechRecognition""")
    page.reload();page.locator('#vt-mic').wait_for();page.locator('#vt-mic').click();expect(page.locator('#vt-text')).to_have_value(re.compile('नमस्ते दुनिया।'))
    page.locator('#vt-mic').click();expect(page.locator('#vt-mic')).to_have_attribute('aria-pressed','false')
    page.locator('#vt-kd').click();assert page.locator('#vt-text').input_value()!='नमस्ते दुनिया। ' and not re.search('[\u0900-\u097F]',page.locator('#vt-text').input_value())
    run();assert get('voice.txt').read_text(encoding='utf-8-sig').strip()!=''
    print('PASS voice typing fallback, fake recognition, punctuation, Kruti Dev and text download')
    # Video to MP3: a 4 second stereo tone (WAV, plus WebM video when ffmpeg exists) becomes a valid MP3; trim and errors.
    import wave,math,struct,shutil,subprocess
    tone=d/'tone.wav'
    with wave.open(str(tone),'wb') as w:
        w.setnchannels(2);w.setsampwidth(2);w.setframerate(44100);w.writeframes(b''.join(struct.pack('<hh',int(9000*math.sin(i*2*math.pi*440/44100)),int(9000*math.sin(i*2*math.pi*660/44100))) for i in range(44100*4)))
    inputs=[tone]
    if shutil.which('ffmpeg'):
        vid=d/'clip.webm';subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i','color=c=blue:s=160x120:d=4','-i',str(tone),'-c:v','libvpx','-c:a','libopus','-shortest',str(vid)],check=True);inputs.append(vid)
    for src in inputs:
        go('video-to-mp3');page.locator('#files').set_input_files(str(src));run()
        mp3=get(src.stem+'.mp3').read_bytes();assert (mp3[0]==0xFF and mp3[1]&0xE0==0xE0) or mp3[:3]==b'ID3',mp3[:4]
        assert 50000<len(mp3)<90000,len(mp3)  # 4 s at 128 kbps is about 64 KB
        assert 'Length 0:04' in page.locator('#result').inner_text()
    go('video-to-mp3');page.locator('#files').set_input_files(str(tone));page.locator('#mp3-quality').select_option('64-mono');page.locator('#mp3-start').fill('1');page.locator('#mp3-end').fill('0:03');run()
    mp3=get('trim.mp3').read_bytes();assert 10000<len(mp3)<22000,len(mp3);assert 'Length 0:02 · 64 kbps mono' in page.locator('#result').inner_text()
    page.locator('#mp3-start').fill('0:09');page.locator('#mp3-end').fill('');page.locator('button[type=submit]').click();expect(page.locator('#status')).to_contain_text('only 0:04 long')
    page.locator('#mp3-start').fill('abc');page.locator('button[type=submit]').click();expect(page.locator('#status')).to_contain_text('Write the time')
    print('PASS video to MP3: WAV and WebM to MP3, mono trim, length and time errors')
    # Court judgment search: fake data host (same JSON shape as the real one), SC name/Hindi/CNR search, HC year and CNR, saved, PDF link.
    import gzip as _gz, json as _js
    _sc={"cols":["title","petitioner","respondent","judge","citation","case_id","cnr","date","disposal","desc","path","year"],"rows":[
        ["RAM LAL versus STATE OF U.P.","RAM LAL","STATE OF U.P.","A. JUDGE","[2020] 1 S.C.R. 1","2020 INSC 5","SCIN010012342020","2020-02-03","Allowed","Bail granted to the accused under section 439","abc_2020_1","2020"],
        ["SITA DEVI versus UNION OF INDIA","SITA DEVI","UNION OF INDIA","B. JUDGE","","2019 INSC 9","SCIN010099992019","2019-05-06","Dismissed","Service matter pension","def_2019_2","2019"]]}
    _hc={"cols":["title","judge","cnr","date","disposal","desc","bench","file","year"],"rows":[
        ["CRL A/1/2024 of MOHAN Vs STATE","C. JUDGE","UPHC010012342024","2024-03-04","Disposed","Criminal appeal","allahabad","mohan.pdf","2024"],
        ["WRIT/2/2024 of GITA Vs BANK","D. JUDGE","UPHC010055552024","2024-07-08","Allowed","Writ about bank loan","lucknow","gita.pdf","2024"]]}
    _man={"updated_utc":"2026-11-22T15:31:58+00:00","sc":{"file":"sc.json.gz","count":2,"bytes":100,"years":[2019,2020]},"hc_count":2,
          "hc":[{"code":"9_13","name":"Allahabad High Court","shards":[{"label":"2024","files":["hc_9_13_2024_1.json.gz"],"count":2,"bytes":200}]}]}
    _files={"manifest.json":_js.dumps(_man).encode(),"sc.json.gz":_gz.compress(_js.dumps(_sc).encode()),"hc_9_13_2024_1.json.gz":_gz.compress(_js.dumps(_hc).encode())}
    def _fake(route):
        name=route.request.url.split('pages.dev/')[1].split('?')[0]
        if name in _files: route.fulfill(status=200,body=_files[name],headers={"Access-Control-Allow-Origin":"*","Content-Type":"application/gzip" if name.endswith('.gz') else "application/json"})
        else: route.fulfill(status=404,body=b"",headers={"Access-Control-Allow-Origin":"*"})
    page.route('https://kaagazkit-faisla.pages.dev/**',_fake)
    page.goto(base+'/tools/court-judgments/');expect(page.locator('#fj-status')).to_contain_text('Supreme Court: 2')
    assert page.locator('button[type=submit]').is_hidden()
    page.locator('#fj-q').fill('राम लाल');page.locator('#fj-q').press('Enter');expect(page.locator('#fj-status')).to_contain_text('1 faisle mile')
    card=page.locator('.fj-card').first;assert 'RAM LAL' in card.inner_text()
    assert card.locator('a.button').get_attribute('href')=='https://indian-supreme-court-judgments.s3.ap-south-1.amazonaws.com/data/pdf/year=2020/english/abc_2020_1_EN.pdf'
    page.locator('#fj-q').fill('pension');page.locator('#fj-go').click();expect(page.locator('#fj-status')).to_contain_text('1 faisle mile');assert 'SITA DEVI' in page.locator('.fj-card').first.inner_text()
    page.locator('.fj-modes button[data-mode=cnr]').click();page.locator('#fj-q').fill('SCIN 0100 1234 2020');page.locator('#fj-go').click();expect(page.locator('#fj-status')).to_contain_text('1 faisle mile')
    page.locator('.fj-card button[data-act=save]').first.click();assert page.locator('.fj-card button[data-act=save]').first.inner_text()=='★ Saved'
    page.locator('.fj-tabs button[data-tab=hc]').click();expect(page.locator('#fj-court')).to_contain_text('Allahabad High Court')
    page.locator('#fj-q').fill('bank');page.locator('#fj-go').click();expect(page.locator('#fj-status')).to_contain_text('1 faisle mile')
    assert page.locator('.fj-card a.button').first.get_attribute('href').endswith('year=2024/court=9_13/bench=lucknow/gita.pdf')
    page.locator('.fj-modes button[data-mode=cnr]').click();page.locator('#fj-q').fill('UPHC010012342024');page.locator('#fj-go').click();expect(page.locator('#fj-status')).to_contain_text('UPHC010012342024 — 1 faisla mila')
    page.locator('.fj-tabs button[data-tab=saved]').click();expect(page.locator('#fj-status')).to_contain_text('1 saved')
    page.goto(base+'/hi/tools/court-judgments/');expect(page.locator('#fj-status')).to_contain_text('Supreme Court: 2')
    assert 'अक्सर पूछे जाने वाले सवाल' in page.locator('.info').inner_text()
    page.unroute('https://kaagazkit-faisla.pages.dev/**')
    external[:]=[u for u in external if not u.startswith('https://kaagazkit-faisla.pages.dev/')]
    print('PASS court judgment search: SC Hindi/name/CNR, HC year/CNR, saved, PDF links, Hindi page')
    go('resume-maker');page.locator('button[type=submit]').click();assert page.locator('#result a').count()==0
    print('PASS resume and biodata PDF, A4 one page, photo and validation')
    # Scan to PDF + OCR: dark background is trimmed to the paper, pages become a PDF, OCR reads the text (all local files).
    from PIL import ImageDraw,ImageFont
    def paper_photo(path,line):
        im=Image.new('RGB',(1600,1200),(45,40,38));dr=ImageDraw.Draw(im);dr.rectangle([300,150,1299,1049],fill=(245,243,236))
        try:font=ImageFont.truetype('DejaVuSans-Bold.ttf',64)
        except OSError:font=ImageFont.load_default(size=64)
        for k,t in enumerate(('SMARTFILE OCR TEST',line,'INVOICE 12345')):dr.text((380,260+k*180),t,fill=(20,20,20),font=font)
        im.save(path,quality=92)
    p1=d/'scan1.jpg';p2=d/'scan2.jpg';paper_photo(p1,'YEAR 2026');paper_photo(p2,'PAGE TWO 2027')
    def scan(lang):
        go('scan-pdf');page.locator('#files').set_input_files([str(p1),str(p2)]);page.locator('#scan-ocr').select_option(lang)
        page.locator('button[type=submit]').click();expect(page.locator('#status')).to_have_text(re.compile(r'^Done'),timeout=180000)
    scan('eng')
    with page.expect_download() as event: page.locator('#result a').first.click()
    out=d/'scan.pdf';event.value.save_as(out);r=PdfReader(out);assert len(r.pages)==2
    with page.expect_download() as event: page.locator('#result a').nth(1).click()
    assert event.value.suggested_filename=='kaagazkit-scan-text.txt'
    pw,ph=r.pages[0].images[0].image.size;assert abs(pw/ph-1000/900)<.06,(pw,ph)
    text=page.locator('#ocr-text').input_value();assert 'SMARTFILE' in text and '2026' in text and '2027' in text,text
    assert 'background trimmed on 2' in page.locator('#result').inner_text()
    scan('hin+eng');mixed=page.locator('#ocr-text').input_value();assert 'SMARTFILE' in mixed and '2026' in mixed,mixed
    # Masked Aadhaar: OCR finds the 12-digit number, the first 8 digits are burned black, the VID is left alone; manual boxes and PDF input work.
    card=Image.new('RGB',(1400,880),'white');dr=ImageDraw.Draw(card)
    try:big=ImageFont.truetype('DejaVuSans-Bold.ttf',72);small=ImageFont.truetype('DejaVuSans.ttf',40)
    except OSError:big=ImageFont.load_default(size=72);small=ImageFont.load_default(size=40)
    dr.text((60,60),'Government of India',fill='black',font=small);dr.text((60,150),'Name: Ram Kumar',fill='black',font=small);dr.text((60,220),'DOB: 01/01/1990',fill='black',font=small)
    dr.text((300,560),'1234 5678 9012',fill='black',font=big);dr.text((300,720),'VID: 9100 2345 6789 0123',fill='black',font=small)
    first8=dr.textbbox((300,560),'1234 5678',font=big);last4=dr.textbbox((300,560),'1234 5678 9012',font=big);last4=(last4[2]-150,last4[1],last4[2],last4[3])
    vid=dr.textbbox((300,720),'VID: 9100 2345',font=small)
    cardp=d/'aadhaar.png';card.save(cardp)
    def mask_dl(btn,name):
        with page.expect_download() as event: page.locator(btn).click()
        out=d/name;event.value.save_as(out);return out
    go('mask-aadhaar');page.locator('#aadhaar-file').set_input_files(str(cardp));page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text(re.compile(r'^Done'),timeout=180000);assert page.locator('#mask-info').inner_text().startswith('1 Aadhaar number covered automatically'),page.locator('#mask-info').inner_text()
    m=Image.open(mask_dl('#mask-jpg','masked.jpg')).convert('L');assert m.size==card.size
    assert __import__('statistics').mean(m.crop(first8).getdata())<40,'first 8 digits not covered'
    assert m.crop(last4).getextrema()==(m.crop(last4).getextrema()[0],255) and m.crop(last4).getextrema()[0]<80,'last 4 digits should stay visible'
    assert m.crop(vid).getextrema()[1]==255,'VID must not be masked'
    box=page.locator('canvas.mask-preview').bounding_box();page.mouse.move(box['x']+box['width']*.75,box['y']+box['height']*.05);page.mouse.down();page.mouse.move(box['x']+box['width']*.95,box['y']+box['height']*.25,steps=5);page.mouse.up()
    assert '2 boxes in total' in page.locator('#mask-info').inner_text()
    m=Image.open(mask_dl('#mask-jpg','masked2.jpg')).convert('L');corner=m.crop((int(1400*.78),int(880*.08),int(1400*.92),int(880*.22)));assert max(corner.getdata())<40,'manual box not burned in'
    page.locator('#mask-undo').click();assert '1 box in total' in page.locator('#mask-info').inner_text()
    cardpdf=d/'e-aadhaar.pdf';card.save(cardpdf,resolution=150)
    go('mask-aadhaar');page.locator('#aadhaar-file').set_input_files(str(cardpdf));page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text(re.compile(r'^Done'),timeout=180000);assert page.locator('#mask-info').inner_text().startswith('1 Aadhaar number covered')
    assert len(PdfReader(mask_dl('#mask-pdf','masked.pdf')).pages)==1
    # Kruti Dev <-> Unicode: both directions, copy-ready text.
    go('krutidev-unicode');page.locator('#kd-text').fill('Hkkjr ljdkj dk dk;kZy; ƒ„…A');page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text(re.compile(r'^Done'));assert page.locator('#kd-result').input_value()=='भारत सरकार का कार्यालय १२३।'
    page.locator('#kd-direction').select_option('to-krutidev');page.locator('#kd-text').fill('श्री कृष्ण प्रिय विद्यालय');page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text(re.compile(r'^Done'));assert page.locator('#kd-result').input_value()=='Jh d`".k fiz; fo|ky;'
    # Live typing: result updates on every key, direction switches by itself, mixed text keeps the chosen direction.
    go('krutidev-unicode');box=page.locator('#kd-text')
    box.press_sequentially('fgUnh Hkk"kk');expect(page.locator('#kd-live')).to_have_text('हिन्दी भाषा');assert page.locator('#kd-direction').input_value()=='to-unicode'
    box.fill('');box.press_sequentially('भारत');expect(page.locator('#kd-live')).to_have_text('Hkkjr');assert page.locator('#kd-direction').input_value()=='to-krutidev'
    page.locator('#kd-clear').click();assert box.input_value()=='' and page.locator('#kd-live').inner_text()==''
    page.locator('#kd-direction').select_option('to-unicode');box.fill('भारत abc');page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_contain_text('already Unicode');assert page.locator('#kd-result').count()==0
    # Calculators: values checked against the standard formulas (bank FD/RD convention, SIP at month start, reducing-balance EMI).
    def calc(slug,fill,ids=()):
        go(slug)
        for k,v in fill.items():
            el=page.locator(k)
            if el.evaluate('e=>e.tagName')=='SELECT': el.select_option(v)
            else: el.fill(v)
        run();return page.locator('#calc-result').inner_text()
    r=calc('fd-calculator',{'#c-amount':'100000','#c-rate':'7','#c-years':'5','#c-months':'0'});assert '₹1,41,477.82' in r and '₹41,477.82' in r,r
    r=calc('fd-calculator',{'#c-amount':'100000','#c-rate':'7','#c-years':'2','#c-months':'6','#c-freq':'0'});assert '₹1,17,500' in r,r
    r=calc('rd-calculator',{'#c-amount':'5000','#c-rate':'6.5','#c-months':'60'});assert '₹3,54,954.1' in r and '₹3,00,000' in r,r
    r=calc('sip-calculator',{'#c-amount':'5000','#c-rate':'12','#c-years':'10'});assert '₹11,61,695.38' in r and '₹6,00,000' in r,r;assert page.locator('#calc-years tr').count()==11
    r=calc('emi-calculator',{'#c-amount':'1000000','#c-rate':'8.5','#c-years':'20','#c-months':'0'});assert '₹8,678.23' in r,r;assert page.locator('#calc-years tr').last.locator('td').last.inner_text()=='₹0'
    r=calc('gst-calculator',{'#c-amount':'1180','#c-gst':'18','#c-mode':'remove'});assert '₹1,000' in r and '₹90 + ₹90' in r,r
    r=calc('percentage-calculator',{'#c-kind':'is','#c-a':'450','#c-b':'600'});assert '75%' in r,r
    r=calc('percentage-calculator',{'#c-kind':'change','#c-a':'80','#c-b':'60'});assert 'decrease 25%' in r,r
    go('percentage-calculator');page.locator('#c-kind').select_option('is');page.locator('#c-a').fill('5');page.locator('#c-b').fill('0');page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_class('error');assert page.locator('#calc-result').count()==0
    print('PASS FD, RD, SIP, EMI, GST and percentage calculators')
    # Income tax FY 2025-26: ₹12.75 lakh salary is tax free in the new regime; known old-regime example.
    go('income-tax-calculator');page.locator('#c-salary').fill('1275000');page.locator('#c-ded').fill('0');run();r=page.locator('#calc-result').inner_text()
    assert re.search(r'Total tax\s+₹0\s',r),r;assert 'new regime saves' in page.locator('#result').inner_text()
    page.locator('#c-salary').fill('1375000');run();assert re.search(r'Total tax\s+₹78,000',page.locator('#calc-result').inner_text())
    page.locator('#c-salary').fill('1000000');page.locator('#c-ded').fill('150000');run();assert re.search(r'Total tax\s+₹\S+\s+₹75,400',page.locator('#calc-result').inner_text()),page.locator('#calc-result').inner_text()
    r=calc('bmi-calculator',{'#c-kg':'70','#c-cm':'170'});assert '24.2' in r and 'Overweight' in r and 'Healthy' in r and '53.5–66.2 kg' in r,r
    r=calc('cgpa-calculator',{'#c-val':'9.2'});assert '87.4%' in r,r
    r=calc('cgpa-calculator',{'#c-dir':'from','#c-formula':'ten','#c-val':'82'});assert '8.2' in r,r
    go('amount-in-words');page.locator('#c-amount').fill('1234567.89');run();r=page.locator('#calc-result').inner_text()
    assert 'Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven Rupees and Eighty Nine Paise Only' in r and 'बारह लाख चौंतीस हज़ार पांच सौ सड़सठ रुपये नवासी पैसे मात्र' in r,r
    # UPI QR: decode the printed QR independently and check the payment link.
    go('upi-qr');page.locator('#upi-id').fill('sharma.store@okhdfcbank');page.locator('#upi-name').fill('Sharma General Store');page.locator('#upi-amount').fill('250');run()
    upi=zxingcpp.read_barcodes(Image.open(get('upi.png')));assert upi and upi[0].text=='upi://pay?pa=sharma.store@okhdfcbank&pn=Sharma%20General%20Store&am=250.00&cu=INR',[x.text for x in upi]
    go('upi-qr');page.locator('#upi-id').fill('not-an-id');page.locator('#upi-name').fill('X');page.locator('button[type=submit]').click();expect(page.locator('#status')).to_have_class('error');assert page.locator('#result a').count()==0
    print('PASS income tax, BMI, CGPA, amount in words and UPI QR')
    # PDF to Word / Excel, Word to PDF and Edit PDF, with a text PDF and a .docx made here (no external files).
    import zipfile
    def make_office_files(d):
        def text_pdf(path,pages):
            # pages: list of [(x,y,size,text)], Helvetica, 595x842
            objs=[];
            def add(b): objs.append(b); return len(objs)
            font=add(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
            kids=[]; pages_id=None
            content_ids=[]
            for items in pages:
                s="".join(f"BT /F1 {sz} Tf {x} {y} Td ({t.replace('(','[').replace(')',']')}) Tj ET\n" for x,y,sz,t in items).encode('latin-1')
                content_ids.append(add(b"<< /Length %d >>\nstream\n"%len(s)+s+b"\nendstream"))
            pages_id=len(objs)+1+len(pages)
            for c in content_ids:
                kids.append(add(f"<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 {font} 0 R >> >> /Contents {c} 0 R >>".encode()))
            assert add(f"<< /Type /Pages /Count {len(kids)} /Kids [{' '.join(f'{k} 0 R' for k in kids)}] >>".encode())==pages_id
            cat=add(f"<< /Type /Catalog /Pages {pages_id} 0 R >>".encode())
            b=bytearray(b"%PDF-1.4\n"); offs=[]
            for i,o in enumerate(objs,1):
                offs.append(len(b)); b+=f"{i} 0 obj\n".encode()+o+b"\nendobj\n"
            x=len(b); b+=f"xref\n0 {len(objs)+1}\n0000000000 65535 f \n".encode()+"".join(f"{o:010d} 00000 n \n" for o in offs).encode()
            b+=f"trailer\n<< /Size {len(objs)+1} /Root {cat} 0 R >>\nstartxref\n{x}\n%%EOF\n".encode(); Path(path).write_bytes(b)
        p1=[(72,780,20,"Monthly Statement"),(72,750,11,"This statement lists the items bought in October by the school office."),(72,736,11,"All amounts are in rupees and include GST."),
            (72,700,11,"Item"),(250,700,11,"Qty"),(330,700,11,"Rate"),(450,700,11,"Amount")]
        rows=[("Rice",2,"45.50","91.00"),("Notebook pack",10,"120.00","1,200.00"),("Printer paper",3,"310.00","930.00"),("Total","","","2,221.00")]
        for i,(a,q,r,m) in enumerate(rows):
            y=684-16*i; p1+=[(72,y,11,a),(250,y,11,str(q)),(330,y,11,r),(450,y,11,m)]
        p2=[(72,780,16,"Notes"),(72,750,11,"Second page text for the Word test, with one short line."),(72,736,11,"Thank you.")]
        text_pdf(d/'table.pdf',[p1,p2])
        im=Image.new('RGB',(400,200),(30,120,200)); im.save(d/'pic.jpg',quality=90)
        W='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"'
        def p(text,style=None,bold=False,num=None,br=False):
            ppr=(f'<w:pStyle w:val="{style}"/>' if style else '')+(f'<w:numPr><w:ilvl w:val="0"/><w:numId w:val="{num}"/></w:numPr>' if num else '')
            r=(f'<w:r><w:rPr>{"<w:b/>" if bold else ""}</w:rPr><w:t xml:space="preserve">{text}</w:t></w:r>')+('<w:r><w:br w:type="page"/></w:r>' if br else '')
            return f'<w:p><w:pPr>{ppr}</w:pPr>{r}</w:p>'
        img='<w:p><w:r><w:drawing><wp:inline><wp:extent cx="2540000" cy="1270000"/><wp:docPr id="1" name="p"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:blipFill><a:blip r:embed="rIdPic"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
        tbl='<w:tbl><w:tblGrid><w:gridCol w:w="3000"/><w:gridCol w:w="2000"/></w:tblGrid>'+''.join(f'<w:tr><w:tc>{p(a)}</w:tc><w:tc>{p(b)}</w:tc></w:tr>' for a,b in (("Name","Marks"),("राम कुमार","88"),("Sita","92")))+'</w:tbl>'
        body=p("Admission Letter","Heading1")+p("Dear parent,")+p("This is ",bold=False)+p("Important: fees are due on 10 December.",bold=True)+p("Bring the admit card",num=1)+p("Bring two photos",num=1)+p("नमस्ते, यह हिंदी पंक्ति है।")+tbl+img+p("End of first page",br=True)+p("Second page starts here.")
        doc=f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document {W}><w:body>{body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>'
        num='<?xml version="1.0" encoding="UTF-8"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:numFmt w:val="decimal"/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>'
        with zipfile.ZipFile(d/'letter.docx','w',zipfile.ZIP_DEFLATED) as z:
            z.writestr('[Content_Types].xml','<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
            z.writestr('_rels/.rels','<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
            z.writestr('word/document.xml',doc); z.writestr('word/numbering.xml',num)
            z.writestr('word/_rels/document.xml.rels','<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdPic" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/pic.jpg"/></Relationships>')
            z.write(d/'pic.jpg','word/media/pic.jpg')
    make_office_files(d)
    go('pdf-to-word');page.locator('#pdf-in').set_input_files(str(d/'table.pdf'));run()
    dx=zipfile.ZipFile(get('table.docx'));doc=dx.read('word/document.xml').decode()
    assert 'Monthly Statement' in doc and 'All amounts are in rupees and include GST.' in doc and doc.count('<w:tbl>')==1 and doc.count('<w:tr>')==5 and '<w:pageBreakBefore/>' in doc,doc[:400]
    page.locator('#pw-mode').select_option('look');run();dx=zipfile.ZipFile(get('look.docx'));assert sorted(n for n in dx.namelist() if n.startswith('word/media/'))==['word/media/image1.jpeg','word/media/image2.jpeg']
    go('pdf-to-excel');page.locator('#pdf-in').set_input_files(str(d/'table.pdf'));run()
    xs=zipfile.ZipFile(get('table.xlsx'));sh=xs.read('xl/worksheets/sheet1.xml').decode()
    assert '<c r="A5" t="inlineStr"><is><t xml:space="preserve">Rice</t></is></c><c r="B5"><v>2</v></c><c r="C5"><v>45.5</v></c><c r="D5"><v>91</v></c>' in sh,sh[:600]
    assert '<c r="D6"><v>1200</v></c>' in sh and '<c r="D8"><v>2221</v></c>' in sh
    page.locator('#px-sheets').select_option('each');run();assert zipfile.ZipFile(get('pages.xlsx')).read('xl/workbook.xml').decode().count('<sheet ')==2
    # Round trip: our own Excel to PDF reads the new workbook.
    go('sheet-pdf');page.locator('#sheet-file').set_input_files(str(d/'table.xlsx'));run();assert 'rows' in page.locator('#result').inner_text()
    go('word-to-pdf');page.locator('#doc-file').set_input_files(str(d/'letter.docx'));run()
    lp=PdfReader(get('letter.pdf'));assert len(lp.pages)==2,len(lp.pages)
    im=lp.pages[0]['/Resources']['/XObject']['/Im0'].get_object();assert (im['/Width'],im['/Height'])==(1240,1754)
    first=Image.open(__import__('io').BytesIO(im._data)).convert('L');assert first.crop((100,100,1140,300)).getextrema()[0]<80  # heading drawn near the top
    blue=Image.open(__import__('io').BytesIO(im._data)).convert('RGB');assert sum(1 for x in range(150,560,20) for y in range(700,900,20) if blue.getpixel((x,y))[2]>150 and blue.getpixel((x,y))[0]<80)>20  # the picture
    bad=d/'old.doc';bad.write_bytes(b'not a docx');go('word-to-pdf');page.locator('#doc-file').set_input_files(str(bad));page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_class('error');assert '.docx' in page.locator('#status').inner_text()
    go('edit-pdf');page.locator('#pdf-files').set_input_files(str(d/'table.pdf'));expect(page.locator('#ed-page')).to_contain_text('Page 1 of 2')
    def drag(x1,y1,x2,y2):
        page.evaluate("document.getElementById('ed-canvas').scrollIntoView({block:'start'})");b=page.locator('#ed-canvas').bounding_box()
        page.mouse.move(b['x']+b['width']*x1,b['y']+b['height']*y1);page.mouse.down();page.mouse.move(b['x']+b['width']*x2,b['y']+b['height']*y2,steps=4);page.mouse.up()
    page.locator('[data-ed=text]').click();page.locator('#ed-text').fill('Approved ठीक है');drag(.5,.05,.5,.05)
    page.locator('[data-ed=white]').click();drag(.1,.115,.6,.14)
    page.locator('[data-ed=mark]').click();drag(.1,.18,.9,.2)
    page.locator('#ed-next').click();expect(page.locator('#ed-page')).to_contain_text('Page 2 of 2 · 3 changes');page.locator('[data-ed=white]').click();drag(.1,.1,.3,.12)
    page.locator('#ed-undo').click();expect(page.locator('#ed-page')).to_contain_text('3 changes');run()
    ep=PdfReader(get('edited.pdf'));t1=ep.pages[0].extract_text();assert 'All amounts' in t1 and len(ep.pages)==2  # white-out only covers
    assert len(ep.pages[0]['/Resources']['/XObject'])==1 and '/XObject' not in (ep.pages[1].get('/Resources') or {})
    go('edit-pdf');page.locator('#pdf-files').set_input_files(str(d/'table.pdf'));expect(page.locator('#ed-page')).to_contain_text('Page 1');page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_class('error');assert 'at least one change' in page.locator('#status').inner_text()
    # Edit text: tap a word in a browser-made PDF (embedded subset fonts), change it; the cover uses the page colour and the new text matches size and colour.
    rp=browser.new_page();rp.set_content('<style>@page{margin:0}body{margin:0;font-family:serif;font-size:20px}p{position:absolute;margin:0;left:80px}</style><p style="top:100px">Received from <b>Ramesh Kumar</b> today.</p><p style="top:160px;color:#a01010">Due date: 10 December 2026</p>');(d/'receipt.pdf').write_bytes(rp.pdf(format='A4'));rp.close()
    go('edit-pdf');page.locator('#pdf-files').set_input_files(str(d/'receipt.pdf'));expect(page.locator('#ed-page')).to_contain_text('Page 1 of 1')
    def tap(xpx,ypx):  # CSS pixels of the source page; 1px = 0.75pt
        page.evaluate("document.getElementById('ed-canvas').scrollIntoView({block:'start'})");b=page.locator('#ed-canvas').bounding_box();page.mouse.click(b['x']+b['width']*xpx*.75/595.28,b['y']+b['height']*ypx*.75/841.89)
    tap(260,112);assert page.locator('#ed-text').input_value()=='Ramesh Kumar',page.locator('#ed-text').input_value()
    page.locator('#ed-text').fill('Suresh Sharma');page.locator('#ed-apply').click();expect(page.locator('#ed-page')).to_contain_text('1 change')
    tap(150,172);assert page.locator('#ed-text').input_value()=='Due date: 10 December 2026',page.locator('#ed-text').input_value()
    page.locator('#ed-text').fill('Due date: 15 January 2027');page.locator('#ed-text').press('Enter');expect(page.locator('#ed-page')).to_contain_text('2 changes')
    tap(600,700);expect(page.locator('#status')).to_have_class('error');run()
    rr=PdfReader(get('receipt-edited.pdf'));xo=rr.pages[0]['/Resources']['/XObject'];assert len(xo)==2
    content=b''.join(c.get_object().get_data() for c in (rr.pages[0]['/Contents'] if isinstance(rr.pages[0]['/Contents'],list) else [rr.pages[0]['/Contents']]))
    assert content.count(b'1 1 1 rg')>=2,content[-400:]  # page-coloured covers (white page)
    reds=[]
    for k in xo:
        img=xo[k].get_object().decode_as_image().convert('RGBA')
        px=[p for p in img.getdata() if p[3]>200];assert px,'empty text picture'
        reds.append(sum(1 for p in px if p[0]>120 and p[1]<80 and p[2]<80)/len(px))
    assert max(reds)>.5 and min(reds)<.1,reds  # the red line stays red, the black name stays black
    print('PASS PDF to Word and Excel, Word to PDF and Edit PDF (including Edit text in the same font)')
    # Image to text: same OCR engine, text only.
    go('image-text');page.locator('#files').set_input_files(str(p1));page.locator('#scan-ocr').select_option('eng');page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text(re.compile(r'^Done'),timeout=180000);t=page.locator('#ocr-text').input_value();assert 'SMARTFILE' in t and '2026' in t,t
    deva=Path('/usr/share/fonts/truetype/freefont/FreeSans.ttf')  # installed by playwright --with-deps on Ubuntu
    if deva.exists():
        im=Image.new('RGB',(1600,1200),(45,40,38));dr=ImageDraw.Draw(im);dr.rectangle([300,150,1299,1049],fill=(245,243,236));fh=ImageFont.truetype(str(deva),72)
        for k,t in enumerate(('भारत सरकार','आधार कार्ड 2026','नाम: राम कुमार')):dr.text((380,260+k*180),t,fill=(20,20,20),font=fh)
        im.save(p1,quality=92);p2=p1;scan('hin');hindi_text=page.locator('#ocr-text').input_value()
        assert 'भारत' in hindi_text and 'आधार' in hindi_text and '2026' in hindi_text,hindi_text
        print('PASS Hindi OCR')
    # PDF to JPG: pdf.js renders selected pages (with a password) at the chosen dpi; several pages come as a ZIP.
    go('pdf-jpg');page.locator('#pdf-in').set_input_files(str(fx/'locked-aes256.pdf'));page.locator('#pdf-pass').fill('ABCD1990');page.locator('#pdf-pages').fill('1,3');run()
    with page.expect_download() as event: page.locator('#result a').click()
    zp=d/'pages.zip';event.value.save_as(zp);z=zipfile.ZipFile(zp);assert z.testzip() is None and z.namelist()==['page-001.jpg','page-003.jpg'],z.namelist()
    shot=Image.open(__import__('io').BytesIO(z.read('page-003.jpg'))).convert('L');assert shot.size==(1239,1754),shot.size  # 595 x 842 pt at 150 dpi
    assert shot.crop((140,200,800,265)).getextrema()[0]<100,'page text was not drawn'  # text baseline 720 pt from the bottom
    go('pdf-jpg');page.locator('#pdf-in').set_input_files(str(heavy));page.locator('#pdf-pages').fill('2');page.locator('#pdf-dpi').select_option('96');run()
    one=Image.open(get('one.jpg'));assert one.format=='JPEG' and one.size==(816,1104),one.size  # 612 x 828 pt at 96 dpi
    go('pdf-jpg');page.locator('#pdf-in').set_input_files(str(fx/'locked-rc4.pdf'));page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text('This PDF needs a password. Enter it and try again.',timeout=30000)
    go('pdf-jpg');page.locator('#pdf-in').set_input_files(str(heavy));page.locator('#pdf-pages').fill('9');page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text('Pages must be between 1 and 3.',timeout=30000)
    # Name and date on photo: exam size, KB range, chosen date style; Hindi names work.
    go('name-date');page.locator('#exam').select_option('upsc-photo');page.locator('#files').set_input_files(str(fixture))
    page.locator('#nd-name').fill('Ram Kumar');page.locator('#nd-date').fill('2026-11-28');run()
    out=get('nd.jpg');im=Image.open(out);kb=out.stat().st_size/1024;assert im.size==(500,500) and 20<=kb<=300,(im.size,kb)
    strip=im.convert('L').crop((0,410,500,500));assert strip.getextrema()==(strip.getextrema()[0],255) and strip.getextrema()[0]<80,'name/date strip missing'
    assert 'Date: 28-11-2026' in page.locator('#result').inner_text()
    go('name-date');page.locator('#exam').select_option('ssc-photo');page.locator('#files').set_input_files(str(fixture));page.locator('#nd-name').fill('राम कुमार');page.locator('#nd-style').select_option('dd.mm.yyyy');page.locator('#nd-date').fill('2026-01-05');run()
    assert Image.open(get('nd-hi.jpg')).size==(350,450) and '05.01.2026' in page.locator('#result').inner_text()
    # Sign PDF: the paper is cut away (PNG with alpha) and the signature lands on the chosen pages only.
    sig=d/'sig.jpg';sg=Image.new('RGB',(900,400),(236,233,226));dr=ImageDraw.Draw(sg)
    for k in range(6):dr.line([(80+k*120,300-k*25),(150+k*120,90+k*20),(210+k*120,280)],fill=(15,25,90),width=9)
    sg.save(sig,quality=90)
    plain3=d/'plain3.pdf';Image.new('RGB',(1240,1754),'white').save(plain3,save_all=True,append_images=[Image.new('RGB',(1240,1754),'white')]*2,resolution=150)
    base_imgs=[len(p.images) for p in PdfReader(plain3).pages]
    def sign(where):
        go('sign-pdf');page.locator('#pdf-files').set_input_files(str(plain3));page.locator('#sig-file').set_input_files(str(sig));page.locator('#sig-pages').select_option(where);run()
        return PdfReader(get('signed-'+where+'.pdf'))
    r=sign('last');assert [len(p.images) for p in r.pages]==[base_imgs[0],base_imgs[1],base_imgs[2]+1]
    added=[x for x in r.pages[2].images if x.image.mode in ('RGBA','LA')];assert added,'signature has no transparency'
    a=added[0].image.getchannel('A');assert a.getextrema()==(0,255) and sum(1 for v in a.getdata() if v==0)>a.size[0]*a.size[1]*.4,'paper not removed'
    assert 'not a certified digital signature' in page.locator('#result').inner_text()
    r=sign('all');assert [len(p.images) for p in r.pages]==[n+1 for n in base_imgs]
    blank=d/'blank.png';Image.new('RGB',(400,200),'white').save(blank)
    go('sign-pdf');page.locator('#pdf-files').set_input_files(str(plain3));page.locator('#sig-file').set_input_files(str(blank));page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text('No signature found. Sign with a dark pen on white paper and try again.',timeout=30000)
    go('photo-sheet');page.locator('#files').set_input_files(str(fixture));page.locator('#paper').select_option('4x6');page.locator('#copies').select_option('6');run()
    sheet=Image.open(get('sheet-6.jpg'));assert sheet.size==(1200,1800);assert '6 photos' in page.locator('#result').inner_text()
    page.locator('#paper').select_option('a4');page.locator('#copies').select_option('12');run()
    sheet=Image.open(get('sheet-12.jpg'));assert sheet.size==(2480,3508);assert '12 photos' in page.locator('#result').inner_text()
    go('crop');page.locator('#files').set_input_files(str(fixture));page.locator('#x').fill('630');page.locator('button[type=submit]').click();expect(page.locator('#status')).to_have_class('error',timeout=30000)
    go('image-to-pdf');page.locator('#files').set_input_files([str(fixture),str(d/'resize.jpg')]);run();reader=PdfReader(get('output.pdf'));assert len(reader.pages)==2;assert all(len(x.images)==1 for x in reader.pages)
    go('convert');page.locator('#files').set_input_files(str(fixture));page.locator('#format').select_option('image/webp');run();im=Image.open(get('converted.webp'));assert im.format=='WEBP' and im.size==(640,480)
    alpha=d/'alpha.png';Image.new('RGBA',(32,32),(255,0,0,0)).save(alpha)
    go('convert');page.locator('#files').set_input_files(str(alpha));page.locator('#format').select_option('image/png');run();im=Image.open(get('alpha-output.png')).convert('RGBA');assert im.getpixel((0,0))[3]==0
    go('inspect');page.locator('#files').set_input_files(str(fixture));run();assert '640 × 480 pixels' in page.locator('#result').inner_text();assert '4:3' in page.locator('#result').inner_text();assert str(fixture.stat().st_size)+' bytes' in page.locator('#result').inner_text()
    # PDFs with distinct page dimensions make order independently verifiable.
    for filename, widths in [('one.pdf',[120,140]),('two.pdf',[220])]:
        writer=PdfWriter()
        for width in widths: writer.add_blank_page(width=width,height=300)
        with (d/filename).open('wb') as fp: writer.write(fp)
    go('merge-pdf');page.locator('#pdf-files').set_input_files([str(d/'one.pdf'),str(d/'two.pdf')]);run()
    merged=get('merged.pdf');assert [int(x.mediabox.width) for x in PdfReader(merged).pages]==[120,140,220]
    go('split-pdf');page.locator('#pdf-files').set_input_files(str(merged));page.locator('#pages').fill('3,1');run();assert [int(x.mediabox.width) for x in PdfReader(get('extracted.pdf')).pages]==[220,120]
    go('split-pdf');page.locator('#pdf-files').set_input_files(str(merged));page.locator('#pages').fill('4');page.locator('button[type=submit]').click();expect(page.locator('#status')).to_have_class('error',timeout=30000);assert page.locator('#result a').count()==0
    enc=PdfWriter();enc.add_blank_page(width=120,height=300);enc.encrypt('test-password')
    with (d/'encrypted.pdf').open('wb') as fp:enc.write(fp)
    go('split-pdf');page.locator('#pdf-files').set_input_files(str(d/'encrypted.pdf'));page.locator('#pages').fill('1');page.locator('button[type=submit]').click();expect(page.locator('#status')).to_have_class('error',timeout=30000);assert page.locator('#result a').count()==0
    go('remove-pdf-pages');page.locator('#pdf-files').set_input_files(str(merged));page.locator('#pages').fill('2');run()
    assert [int(x.mediabox.width) for x in PdfReader(get('removed.pdf')).pages]==[120,220]
    go('remove-pdf-pages');page.locator('#pdf-files').set_input_files(str(merged));page.locator('#pages').fill('1-3');page.locator('button[type=submit]').click();expect(page.locator('#status')).to_have_class('error',timeout=30000);assert page.locator('#result a').count()==0
    go('reorder-pdf');page.locator('#pdf-files').set_input_files(str(merged));page.locator('#pages').fill('3,1,2');run()
    assert [int(x.mediabox.width) for x in PdfReader(get('reordered.pdf')).pages]==[220,120,140]
    go('reorder-pdf');page.locator('#pdf-files').set_input_files(str(merged));page.locator('#pages').fill('1,2');page.locator('button[type=submit]').click();expect(page.locator('#status')).to_have_class('error',timeout=30000)
    go('rotate-pdf');page.locator('#pdf-files').set_input_files(str(merged));page.locator('#pages').fill('2');run()
    rotated=get('rotated.pdf');assert [x.rotation for x in PdfReader(rotated).pages]==[0,90,0]
    go('rotate-pdf');page.locator('#pdf-files').set_input_files(str(rotated));page.locator('#rotation').select_option('180');run()
    assert [x.rotation for x in PdfReader(get('rotate-all.pdf')).pages]==[180,270,180]
    go('watermark-pdf');page.locator('#pdf-files').set_input_files(str(rotated));page.locator('#watermark').fill('DRAFT');run()
    assert all('DRAFT' in x.extract_text() for x in PdfReader(get('watermarked.pdf')).pages)
    go('number-pdf');page.locator('#pdf-files').set_input_files(str(rotated));page.locator('#start-number').fill('7');run()
    numbered=PdfReader(get('numbered.pdf'));assert [x.extract_text().strip() for x in numbered.pages]==['7','8','9'];assert [x.rotation for x in numbered.pages]==[0,90,0]
    for slug in ('remove-pdf-pages','reorder-pdf','rotate-pdf','watermark-pdf','number-pdf'):
        go(slug);page.locator('#pdf-files').set_input_files(str(d/'encrypted.pdf'))
        if slug in ('remove-pdf-pages','reorder-pdf'):page.locator('#pages').fill('1')
        if slug=='watermark-pdf':page.locator('#watermark').fill('DRAFT')
        page.locator('button[type=submit]').click();expect(page.locator('#status')).to_have_class('error',timeout=30000);assert page.locator('#result a').count()==0
    print('PASS PDF remove, reorder, rotate, watermark, page numbers, invalid selection and encrypted rejection')
    for value in ('https://example.com/smartfile','नमस्ते KaagazKit'):
        go('qr');page.locator('#qr-text').fill(value);run();decoded=zxingcpp.read_barcode(Image.open(get('code.png')));assert decoded is not None and decoded.text==value,decoded
    print('PASS PDF merge/extract, invalid range, encrypted rejection and independently decoded QR')
    go('age');page.locator('#birth').fill('2000-02-29');page.locator('#asof').fill('2023-02-28');run();assert '23 years, 0 months, 0 days' in page.locator('#result').inner_text()
    go('words');page.locator('#text').fill('hello world\nthree');run();assert '3 words' in page.locator('#result').inner_text()
    page.goto(base+'/hi/')
    assert page.locator('html').get_attribute('lang')=='hi'
    page.locator('#tool-search').fill('हस्ताक्षर')
    hrefs=page.locator('.tile:visible').evaluate_all("(xs)=>xs.map(x=>x.getAttribute('href'))")
    assert sorted(hrefs)==['/hi/tools/exam-photo/','/hi/tools/sign-pdf/','/hi/tools/signature/'],hrefs
    page.locator('#clear-search').click()
    assert page.locator('.tile:visible').count()==57
    assert page.locator('.tile').count()==57
    assert page.locator('.tile .tool-icon svg').count()==57
    assert page.locator('.tool-group').count()==4
    for slug in ('exam-photo','compress-pdf','id-card','sheet-pdf','unlock-pdf','scan-pdf','pdf-jpg','name-date','sign-pdf','image-text','mask-aadhaar','krutidev-unicode','lock-pdf','typing-test','resume-maker','fd-calculator','rd-calculator','sip-calculator','emi-calculator','gst-calculator','percentage-calculator','income-tax-calculator','upi-qr','amount-in-words','cgpa-calculator','bmi-calculator','pdf-to-word','pdf-to-excel','word-to-pdf','edit-pdf','compress','resize','signature','crop','passport','image-to-pdf','age','convert','inspect','merge-pdf','split-pdf','qr','words','remove-pdf-pages','rotate-pdf','reorder-pdf','watermark-pdf','number-pdf','photo-sheet','photo-studio','background-changer'):
        page.goto(base+'/hi/tools/'+slug+'/')
        assert page.locator('html').get_attribute('lang')=='hi'
        assert page.locator('#fields label').count()>0
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),slug
        assert page.locator('nav a.language').get_attribute('href')=='/tools/'+slug+'/'
    page.goto(base+'/hi/tools/compress/');page.locator('#files').set_input_files(str(fixture));page.locator('[data-kb="20"]').click();page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text('तैयार। अपना परिणाम जांचें।',timeout=30000)
    assert get('hi-20.jpg').stat().st_size<=20*1024
    page.goto(base+'/hi/tools/age/');page.locator('#birth').fill('2000-02-29');page.locator('#asof').fill('2023-02-28');page.locator('button[type=submit]').click()
    expect(page.locator('#result')).to_contain_text('23 साल, 0 महीने, 0 दिन')
    page.goto(base+'/hi/tools/rotate-pdf/');page.locator('#pdf-files').set_input_files(str(merged));page.locator('button[type=submit]').click()
    expect(page.locator('#status')).to_have_text('तैयार। अपना परिणाम जांचें।',timeout=30000)
    assert [x.rotation for x in PdfReader(get('hi-rotated.pdf')).pages]==[90,90,90]
    print('PASS Hindi pages, language links, compression, age and rotation results')
    assert not errors,errors;assert not external,external
    print('PASS resize, crop, signature, ID photo, PDF, age, word count and no external requests')
    screenshots=ROOT/'preview-output'/'screenshots'
    screenshots.mkdir(parents=True,exist_ok=True)
    for name,url,width,height in [('home-mobile','/',390,844),('home-desktop','/',1280,900),('hindi-home','/hi/',390,844),('compress-mobile','/tools/compress/',390,844),('pdf-mobile','/tools/merge-pdf/',390,844),('hindi-compress','/hi/tools/compress/',390,844)]:
        page.set_viewport_size({'width':width,'height':height})
        page.goto(base+url)
        page.screenshot(path=str(screenshots/(name+'.png')),full_page=False)
    # PWA: installable manifest, own-origin service worker, pages keep connect-src 'none', tools open offline.
    man=page.request.get(base+'/manifest.webmanifest').json()
    assert man['display']=='standalone' and man['start_url']=='/' and {i['sizes'] for i in man['icons']}=={'192x192','512x512'}
    for icon in man['icons']:assert Image.open(__import__('io').BytesIO(page.request.get(base+icon['src']).body())).size==tuple(map(int,icon['sizes'].split('x')))
    assert "connect-src 'self'" in page.request.get(base+'/sw.js').headers['content-security-policy']
    assert "connect-src 'none'" in page.request.get(base+'/tools/compress/').headers['content-security-policy']
    page.goto(base+'/tools/compress/');assert page.evaluate("navigator.serviceWorker.ready.then(r=>r.scope)")==base+'/'
    page.reload();page.wait_for_function("navigator.serviceWorker.controller!==null",timeout=15000)
    page.context.set_offline(True)
    try:
        for url,lang in (('/tools/compress-pdf/','en'),('/hi/tools/sheet-pdf/','hi'),('/','en')):
            page.goto(base+url);assert page.locator('html').get_attribute('lang')==lang,url
            if 'tools' in url:page.locator('#fields label').first.wait_for()
        page.goto(base+'/tools/exam-photo/');page.locator('#files').set_input_files(str(fixture));run();assert page.locator('#result a').count()==1
    finally:
        page.context.set_offline(False)
    print('PASS PWA manifest, icons, service worker scope, page CSP unchanged and offline tool pages')
    assert not errors,errors;assert not external,external
    browser.close()
server.shutdown()
