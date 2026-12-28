/* The "learn" page: a lesson shown as pictures and taught aloud: with our recording when the chapter has one (lesson-voice.js),
   else line by line with the phone's or browser's own Hindi voice (speechSynthesis). Without a Hindi voice the lines move on by themselves, silently. Nothing is recorded or saved. */
(function(root){
"use strict";
const $=id=>document.getElementById(id),synth=root.speechSynthesis;
let listed=false;let hindi=true,course=null,subject=0,lesson=null,part=0,row=0,playing=false,turn=0,timer=0,current=null,quiz=[];
const H=(e,h)=>hindi?h:e;
const isHindi=v=>/^hi([-_]|$)/i.test(v.lang||"");
/* The voice to use; null = let the phone choose (its list is not ready); false = there is no Hindi voice. */
function voice(){if(!synth||!root.SpeechSynthesisUtterance)return false;const all=synth.getVoices();if(!all.length)return null;const hi=all.filter(isHindi);/* the most human one first: "Natural" and Google voices, then any other */const rank=v=>/natural|neural/i.test(v.name)?0:/google/i.test(v.name)?1:v.localService?2:3;return hi.sort((a,b)=>rank(a)-rank(b))[0]||false;}
function markup(h){hindi=h;return `<div class="full" id="ln-courses"><h3>${H("What do you want to learn?","क्या पढ़ना है?")}</h3><div class="mt-icons">${root.SmartCourses.map(c=>`<button type="button" data-course="${c.id}"><span aria-hidden="true">${c.icon}</span><b>${c.name[h?1:0]}</b></button>`).join("")}</div></div><label class="full">${H("1. Choose a course","1. कोर्स चुनो")}<select id="ln-course">${root.SmartCourses.map(c=>`<option value="${c.id}">${c.name[h?1:0]}</option>`).join("")}</select></label><p class="full form-note" id="ln-course-note"></p>
<h3 class="full ln-step">${H("2. Choose a subject","2. विषय चुनो")}</h3><div class="full ln-subjects" id="ln-subjects" role="group" aria-label="${H("Subject","विषय")}"></div>
<h3 class="full ln-step">${H("3. Choose a chapter","3. अध्याय चुनो")}</h3><div class="full ln-topics" id="ln-topics" role="group" aria-label="${H("Chapter","अध्याय")}"></div>
<section class="full ln-stage" aria-label="${H("Lesson","पाठ")}"><p class="ln-pos" id="ln-pos"></p><div class="ln-picture" id="ln-picture" lang="hi"></div><div class="ln-bar"><progress id="ln-progress" value="0" max="24" aria-label="${H("Lesson progress","पाठ कितना हुआ")}"></progress></div><p class="ln-caption" id="ln-caption" lang="hi"></p><p class="ln-credit" id="ln-credit"></p></section>
<div class="full ln-controls"><button type="button" id="ln-prev">◀ ${H("Back","पीछे")}</button><button type="button" class="button" id="ln-play"></button><button type="button" id="ln-next">${H("Next","आगे")} ▶</button></div>
<section class="full ln-ask"><h3><label for="ln-question">🙋 ${H("Any doubt? Ask here","कोई सवाल? यहीं पूछो")}</label></h3><p class="form-note">${H("The lecture waits while you ask. Type a question, such as “sandhi kya hai” or “200 ka 15%”. The answer is looked up in our own chapters on this device. It is not an AI and does not know everything.","पूछते समय लेक्चर रुक जाएगा। सवाल लिखो, जैसे “संधि क्या है” या “200 का 15%”। जवाब हमारे अध्यायों में से इसी फोन पर ढूंढा जाता है। यह AI नहीं है और सब कुछ नहीं जानता।")}</p><div class="ln-askrow"><input id="ln-question" type="text" maxlength="150" autocomplete="off" enterkeyhint="search"><button type="button" class="button" id="ln-askgo">${H("Ask","पूछो")}</button></div><div id="ln-answer" lang="hi" role="status"></div></section>
<label class="full ln-speed">${H("Voice speed","आवाज़ की रफ्तार")}<select id="ln-speed"><option value="0.75">${H("Slow","धीमी")}</option><option value="0.95" selected>${H("Normal","सामान्य")}</option><option value="1.2">${H("Fast","तेज़")}</option></select></label>
<p class="full form-note" id="ln-note" role="status"></p>
<section class="full ln-text"><h3 id="ln-title" lang="hi"></h3><div id="ln-lines" lang="hi"></div></section>
<section class="full ln-points"><h3>${H("Remember","याद रखो")}</h3><ul id="ln-points" lang="hi"></ul><p id="ln-trick" lang="hi"></p></section>
<section class="full" id="ln-quiz" lang="hi"></section>`;}
function note(t=""){$("ln-note").textContent=t;}
function noVoice(){return H("No Hindi voice was found on this device, so the lesson runs without sound. On Android: Settings → search “Text-to-speech” → Google → install Hindi, then open this page again.","इस फोन या ब्राउज़र में हिंदी आवाज़ नहीं मिली, इसलिए पाठ बिना आवाज़ चलेगा। Android में: सेटिंग्स → “Text-to-speech” खोजें → Google → हिंदी आवाज़ इंस्टॉल करें, फिर यह पेज दोबारा खोलें।");}
function button(){$("ln-play").textContent=playing?`⏸ ${H("Stop","रोकें")}`:`▶ ${H("Play lecture","लेक्चर चलाओ")}`;$("ln-play").setAttribute("aria-pressed",String(playing));document.querySelector(".ln-stage").classList.toggle("playing",playing);}
function mark(){if(!lesson)return;const p=lesson.parts[part];$("ln-progress").max=lesson.parts.reduce((s,x)=>s+x.lines.length,0);$("ln-progress").value=lesson.parts.slice(0,part).reduce((s,x)=>s+x.lines.length,0)+row+1;$("ln-caption").textContent=root.SmartLessons.shown(p.lines[row]);document.querySelectorAll("#ln-lines li").forEach(x=>{const on=x.dataset.at===part+"-"+row;x.classList.toggle("on",on);if(on)x.setAttribute("aria-current","true");else x.removeAttribute("aria-current");});}
function show(){const p=lesson.parts[part],n=lesson.parts.length,S=root.SmartLessons;$("ln-pos").textContent=`${H("Part","हिस्सा")} ${part+1}/${n} · ${lesson.name}`;picture(part,$("ln-picture"),$("ln-credit"));
 $("ln-prev").disabled=part===0;$("ln-next").disabled=part===n-1;mark();}
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
/* The picture board of a chapter from data/lessons: "f:" steps with arrows, "c:" cards, "r:" a table. */
function board(spec){const kind=spec[0],e=node("div","ln-board ln-"+kind),items=spec.slice(2).split(kind==="f"?">":";").map(t=>t.trim());
 if(kind==="f")items.forEach((t,i)=>{if(i){const a=node("i","","➜");a.setAttribute("aria-hidden","true");e.append(a);}e.append(node("span","",t));});
 else for(const t of items){const m=t.match(/^(\S|.+?\S)=(?=\S)(.*)$/),d=node("div");if(m)d.append(node("b","",m[1]),node("span","",m[2]));else d.append(node("b","",t));e.append(d);}
 return e;}
/* Part i in a box: a real photo with its label and credit, the chapter's board, or the drawing (also when the photo cannot load, as offline). */
function picture(i,box,credit){const p=lesson.parts[i],f=(root.SmartLessonPhotos||{})[lesson.id+"-"+(i+1)];credit.replaceChildren();box.classList.toggle("ln-boardbox",!!p.board);
 const drawing=()=>{credit.replaceChildren();if(p.board)box.replaceChildren(board(p.board));else box.innerHTML=`<svg viewBox="0 0 400 225" role="img" aria-label="${p.title}">${p.art()}</svg>`;};if(!f){drawing();return;}
 const img=node("img"),link=(t,u)=>{const a=node("a","",t);a.href=u;a.target="_blank";a.rel="noopener noreferrer";return a;};img.alt=f.label;img.width=800;img.height=450;img.loading="lazy";img.onerror=()=>{if(img.isConnected)drawing();};img.src=`/assets/lessons/${lesson.id}-${i+1}.jpg`;const photo=node("div","ln-photo");photo.append(img,node("span","ln-label",f.label));box.replaceChildren(photo,...(p.board?[board(p.board)]:[]));
 credit.replaceChildren(H("Photo: ","फोटो: "),link(f.by,f.page),", ",f.licurl?link(f.lic,f.licurl):f.lic,H(" (cropped)"," (काटी गई)"));}
/* The whole chapter in large letters: every part with its picture and lines. A tap on a line reads from there. */
function whole(){$("ln-title").textContent=`${lesson.icon} ${lesson.name}`;$("ln-lines").replaceChildren(...lesson.parts.map((p,i)=>{const a=node("article","ln-part"),pic=node("div","ln-picture"),credit=node("p","ln-credit"),ol=node("ol");picture(i,pic,credit);
 ol.append(...p.lines.map((t,j)=>{const li=node("li"),b=node("button","",root.SmartLessons.shown(t));li.dataset.at=i+"-"+j;b.type="button";b.addEventListener("click",()=>{halt();part=i;row=j;show();play();});li.append(b);return li;}));a.append(node("h4","",`${i+1}. ${p.title}`),pic,credit,ol);return a;}));}
function halt(){turn++;clearTimeout(timer);if(audio)audio.pause();if(playing&&synth)synth.cancel();current=null;playing=false;button();}
function forward(mine){if(mine!==turn)return;const p=lesson.parts[part];if(row<p.lines.length-1){row++;mark();}else if(part<lesson.parts.length-1){part++;row=0;show();}else{halt();part=0;row=0;show();note(H("Lesson finished. Now try the questions below.","पाठ पूरा हुआ। अब नीचे के सवाल करके देखो।"));return;}say(mine);}
function silent(mine){timer=setTimeout(()=>forward(mine),1600+lesson.parts[part].lines[row].length*65/Number($("ln-speed").value));}
let mute=false,audio=null,ahead=null,broken=false; /* ahead: fetches the next line early; broken: the recording cannot be played now, as offline */
const recorded=()=>!broken&&!!lesson&&(root.SmartLessonVoice||{})[lesson.id];
const clip=(i,j)=>`/assets/voice/${lesson.id}-${i+1}-${j+1}.mp3?v=${recorded()[i][0]}`;
/* Plays our recording of the current line. If it cannot play, the phone's voice goes on from here. */
function record(mine){const a=audio=audio||new root.Audio(),lines=lesson.parts[part].lines.length,fail=()=>{if(mine!==turn||broken)return;broken=true;a.pause();say(mine);};
 a.onended=()=>forward(mine);a.onerror=fail;a.src=clip(part,row);a.defaultPlaybackRate=a.playbackRate=Number($("ln-speed").value)/0.95;const p=a.play();if(p)p.catch(e=>{if(e.name!=="AbortError")fail();});
 const next=row<lines-1?[part,row+1]:part<lesson.parts.length-1?[part+1,0]:null;if(next){ahead=ahead||new root.Audio();ahead.preload="auto";ahead.src=clip(...next);}}
function say(mine){if(mine!==turn)return;if(recorded()){record(mine);return;}const v=voice();if(v===false||mute){note(noVoice());silent(mine);return;}
 const u=new root.SpeechSynthesisUtterance(root.SmartLessons.spoken(lesson.parts[part].lines[row]));current=u;u.lang="hi-IN";if(v)u.voice=v;u.rate=Number($("ln-speed").value);let begun=false,over=false;
 const quiet=()=>{if(over||mine!==turn)return;over=true;mute=true;synth.cancel();note(noVoice());silent(mine);};
 clearTimeout(timer);timer=setTimeout(()=>{if(!begun)quiet();},6000);
 u.onstart=()=>{begun=true;clearTimeout(timer);};
 u.onend=()=>{if(over||mine!==turn)return;over=true;clearTimeout(timer);timer=setTimeout(()=>forward(mine),350);};
 u.onerror=quiet;synth.speak(u);}
function play(){halt();waiting=false;mute=false;broken=false;note();playing=true;button();if(synth)synth.cancel();say(++turn);}
function move(step){const was=playing;halt();part=Math.max(0,Math.min(lesson.parts.length-1,part+step));row=0;show();if(was)play();}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function questions(){quiz=lesson.quiz.map(q=>({q:q[0],right:q[1],why:q[5],options:shuffle(q.slice(1,5))}));const make=(n,t,c)=>{const e=document.createElement(n);if(t)e.textContent=t;if(c)e.className=c;return e;};
 const title=make("h3",H("Check yourself","अब तुम बताओ"));title.lang=hindi?"hi":"en";
 $("ln-quiz").replaceChildren(title,...quiz.map((q,i)=>{const f=make("fieldset","","ln-q");f.append(make("legend",`${i+1}. ${q.q}`));for(const o of q.options){const l=make("label"),r=make("input");r.type="radio";r.name=`ln-q${i}`;r.value=o;l.append(r,make("span",o));f.append(l);}const why=make("p","","ln-why");why.hidden=true;f.append(why);return f;}));}
function open(id,focus){halt();picking(false);lesson=root.SmartLessons.LESSONS.find(l=>l.id===id)||root.SmartLessons.LESSONS.find(l=>l.id==="delhi-sultanate");part=0;row=0;broken=false;note(voice()===false&&!recorded()?noVoice():"");locate(lesson.id);$("tool-form").classList.remove("ln-none");menu();
 $("ln-points").hidden=!lesson.points.length;whole();$("ln-points").replaceChildren(...lesson.points.map(t=>{const li=document.createElement("li");li.textContent=t;return li;}));$("ln-trick").textContent=`🧠 ${lesson.trick}`;$("result").replaceChildren();$("status").textContent="";show();questions();button();if(focus)document.querySelector(".ln-stage").scrollIntoView({block:"start"});}
const ready=k=>root.SmartLessons.LESSONS.find(l=>l.id===k[0]);
const choice=(name,small,on,click)=>{const b=document.createElement("button"),n=document.createElement("b"),s=document.createElement("small");b.type="button";n.textContent=name;s.textContent=small;b.append(n,s);b.setAttribute("aria-pressed",String(on));b.addEventListener("click",click);return b;};
/* Draws the chosen course: its subjects, and the chosen subject's chapters. */
function menu(){const L=hindi?1:0,s=course.subjects[subject];$("ln-course").value=course.id;$("ln-course-note").textContent=course.note[L];{const f=document.querySelector(".forms");if(f)f.hidden=course.id!=="ssc-gd";}
 $("ln-subjects").replaceChildren(...course.subjects.map((u,i)=>choice(u.name[L],hindi?`${u.chapters.length} अध्याय · ${u.chapters.filter(k=>k[2]||ready(k)).length} तैयार`:`${u.chapters.length} chapters · ${u.chapters.filter(k=>k[2]||ready(k)).length} ready`,i===subject,()=>{subject=i;first();})));
 $("ln-topics").replaceChildren(...s.chapters.map((k,i)=>{const l=ready(k),b=choice(`${i+1}. ${l&&!hindi?l.en:k[1]}`,l||k[2]?H("Ready ▶","तैयार ▶"):H("Coming soon","जल्द आएगा"),!!l&&l===lesson,()=>{if(k[2]){halt();root.location.href=`${hindi?"/hi":""}/tools/${k[2]}`;}else choose(l.id,true);});b.dataset.topic=k[0];b.disabled=!l&&!k[2];return b;}));}
/* The first step: the courses as icons, nothing else. */
function picking(on){$("tool-form").classList.toggle("ln-pick",on);}
function pick(){halt();lesson=null;$("result").replaceChildren();$("status").textContent="";const f=document.querySelector(".forms");if(f)f.hidden=false;picking(true);}
/* Opens the subject's first ready chapter; with none, only the list shows. */
function first(){const k=course.subjects[subject].chapters.find(ready);$("tool-form").classList.toggle("ln-none",!k);if(k)choose(k[0],false);else{halt();lesson=null;$("result").replaceChildren();$("status").textContent="";menu();}}
function choose(id,scroll){open(id,scroll);history.replaceState(null,"","#"+id);}
/* The course and subject a chapter belongs to; the open course first. */
function locate(id){for(const c of [course,...root.SmartCourses]){const i=c?c.subjects.findIndex(s=>s.chapters.some(k=>k[0]===id)):-1;if(i>=0){course=c;subject=i;return;}}}
function setup(){course=root.SmartCourses[0];$("ln-course").addEventListener("change",()=>{course=root.SmartCourses.find(c=>c.id===$("ln-course").value);subject=Math.max(0,course.subjects.findIndex(s=>s.chapters.some(ready)));first();});
 const go=()=>ask($("ln-question").value);$("ln-askgo").addEventListener("click",go);$("ln-question").addEventListener("focus",()=>{if(playing){halt();waiting=true;}});$("ln-question").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();go();}});
 $("ln-play").addEventListener("click",()=>playing?halt():play());$("ln-prev").addEventListener("click",()=>move(-1));$("ln-next").addEventListener("click",()=>move(1));$("ln-speed").addEventListener("change",()=>{if(playing)play();});
 root.addEventListener("pagehide",halt);document.addEventListener("visibilitychange",()=>{if(document.hidden)halt();});if(synth&&synth.addEventListener)synth.addEventListener("voiceschanged",()=>{if(!playing&&voice())note();});
 for(const b of document.querySelectorAll("[data-course]"))b.addEventListener("click",()=>{listed=true;root.location.hash=b.dataset.course;root.scrollTo(0,0);});
 /* Back goes to the course icons when the course was chosen there, else to the home page. */
 document.addEventListener("click",e=>{if(!e.target.closest(".back")||!listed||!root.location.hash)return;e.preventDefault();e.stopImmediatePropagation();listed=false;history.pushState(null,"",root.location.pathname);pick();root.scrollTo(0,0);},true);
 const at=()=>{const id=root.location.hash.slice(1),c=root.SmartCourses.find(c=>c.id===id);if(!id)pick();else if(c){course=c;subject=0;picking(false);first();}else open(id,false);};root.addEventListener("hashchange",at);at();}
/* "Ask the teacher": the part of a chapter that fits the question best, found on this device (teacher.js). */
function read(lines){halt();const v=voice();if(v===false){note(noVoice());return;}synth.cancel();for(const t of lines){const u=new root.SpeechSynthesisUtterance(root.SmartLessons.spoken(t));u.lang="hi-IN";if(v)u.voice=v;u.rate=Number($("ln-speed").value);synth.speak(u);}}
let waiting=false; /* the lecture stopped for a question */
function ask(q){const box=$("ln-answer"),more=[];if(waiting){const on=node("button","button","▶ लेक्चर आगे चलाओ");on.type="button";on.addEventListener("click",()=>{play();document.querySelector(".ln-stage").scrollIntoView({block:"start"});});more.push(on);}if(!q.trim()){$("ln-question").focus();return;}const a=root.SmartTeacher.answer(q,root.SmartLessons.LESSONS);
 if(!a){box.replaceChildren(node("p","","इसका जवाब अभी मेरे अध्यायों में नहीं है। सवाल को छोटे और आसान शब्दों में लिखकर देखो।"),...more);return;}
 const lines=a.sum||a.part.lines,listen=node("button","button","🔊 जवाब सुनो");listen.type="button";listen.addEventListener("click",()=>read(lines));const out=[node("h4","",a.sum?"हिसाब":a.part.title)];if(a.part&&a.part.board)out.push(board(a.part.board));out.push(...lines.map(t=>node("p","",root.SmartLessons.shown(t))),listen);
 for(const l of a.lessons||[]){const b=node("button","ln-more",`${l.icon} पूरा अध्याय: ${l.name}`);b.type="button";b.addEventListener("click",()=>choose(l.id,true));out.push(b);}
 box.replaceChildren(...out,...more);}
/* Marks the questions; returns [right, total, unanswered]. */
function check(){halt();if(!lesson)return [0,0,0];let right=0,left=0;quiz.forEach((q,i)=>{const f=$("ln-quiz").querySelectorAll("fieldset")[i],r=f.querySelector("input:checked"),why=f.querySelector(".ln-why");if(!r)left++;const ok=!!r&&r.value===q.right;if(ok)right++;f.classList.toggle("good",ok);f.classList.toggle("bad",!ok);why.hidden=false;why.textContent=(ok?"✅ सही! ":r?"❌ ":"⏺ ")+`सही जवाब: ${q.right}। ${q.why}`;});return [right,quiz.length,left];}
root.SmartLearn={markup,setup,check};
})(globalThis);
