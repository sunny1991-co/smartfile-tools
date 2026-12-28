/* The "learn" page: a lesson shown as pictures and taught aloud: with our recording when the chapter has one (lesson-voice.js),
   else line by line with the phone's or browser's own Hindi voice (speechSynthesis). Without a Hindi voice the lines move on by themselves, silently. Nothing is recorded or saved. */
(function(root){
"use strict";
const $=id=>document.getElementById(id),synth=root.speechSynthesis;
let hindi=true,course=null,subject=0,lesson=null,part=0,row=0,playing=false,turn=0,timer=0,current=null,quiz=[];
const H=(e,h)=>hindi?h:e;
const isHindi=v=>/^hi([-_]|$)/i.test(v.lang||"");
/* The voice to use; null = let the phone choose (its list is not ready); false = there is no Hindi voice. */
function voice(){if(!synth||!root.SpeechSynthesisUtterance)return false;const all=synth.getVoices();if(!all.length)return null;const hi=all.filter(isHindi);/* the most human one first: "Natural" and Google voices, then any other */const rank=v=>/natural|neural/i.test(v.name)?0:/google/i.test(v.name)?1:v.localService?2:3;return hi.sort((a,b)=>rank(a)-rank(b))[0]||false;}
function markup(h){hindi=h;return `<div class="full" id="ln-courses"></div><section class="full ln-stage" aria-label="${H("Lesson","पाठ")}"><p class="ln-pos" id="ln-pos"></p><div class="ln-picture" id="ln-picture" lang="hi"></div><div class="ln-bar"><progress id="ln-progress" value="0" max="24" aria-label="${H("Lesson progress","पाठ कितना हुआ")}"></progress></div><p class="ln-caption" id="ln-caption" lang="hi"></p><p class="ln-credit" id="ln-credit"></p></section>
<div class="full ln-controls"><button type="button" id="ln-prev">◀ ${H("Back","पीछे")}</button><button type="button" class="button" id="ln-play"></button><button type="button" id="ln-next">${H("Next","आगे")} ▶</button></div>
<section class="full ln-ask"><h3><label for="ln-question">🙋 ${H("Any doubt? Ask here","कोई सवाल? यहीं पूछो")}</label></h3><p class="form-note">${H("Answers come from our own chapters. This is not an AI.","जवाब हमारे अपने अध्यायों से आता है। यह AI नहीं है।")}</p><div class="ln-askrow"><input id="ln-question" type="text" maxlength="150" autocomplete="off" enterkeyhint="search"><button type="button" class="button" id="ln-askgo">${H("Ask","पूछो")}</button></div><div id="ln-answer" lang="hi" role="status"></div></section>
<label class="full ln-speed">${H("Voice speed","आवाज़ की रफ्तार")}<select id="ln-speed"><option value="0.75">${H("Slow","धीमी")}</option><option value="0.95" selected>${H("Normal","सामान्य")}</option><option value="1.2">${H("Fast","तेज़")}</option></select></label>
<p class="full form-note" id="ln-note" role="status"></p>
<section class="full ln-text"><h3 id="ln-title" lang="hi"></h3><div id="ln-lines" lang="hi"></div></section>
<section class="full ln-points"><h3>${H("Remember","याद रखो")}</h3><ul id="ln-points" lang="hi"></ul><p id="ln-trick" lang="hi"></p></section>
<section class="full" id="ln-quiz" lang="hi"></section><a class="full ln-after" id="ln-after"></a>`;}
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
function open(id){halt();picking(false);lesson=root.SmartLessons.LESSONS.find(l=>l.id===id)||root.SmartLessons.LESSONS.find(l=>l.id==="delhi-sultanate");part=0;row=0;broken=false;note(voice()===false&&!recorded()?noVoice():"");locate(lesson.id);heading(lesson.name);after();
 $("ln-points").hidden=!lesson.points.length;whole();$("ln-points").replaceChildren(...lesson.points.map(t=>{const li=document.createElement("li");li.textContent=t;return li;}));$("ln-trick").textContent=`🧠 ${lesson.trick}`;$("result").replaceChildren();$("status").textContent="";show();questions();button();}
/* The next lecture of the same subject. */
function after(){const all=course.subjects[subject].chapters.filter(ready),k=all[all.findIndex(x=>x[0]===lesson.id)+1],a=$("ln-after");a.hidden=!k;if(k){const l=ready(k);a.href="#"+k[0];a.textContent=`${H("Next lecture","अगला लेक्चर")}: ${hindi?k[1]:l.en} ▶`;}}
const ready=k=>root.SmartLessons.LESSONS.find(l=>l.id===k[0]);
/* CBSE board: classes, then subjects. Only what is ready opens; the rest says "coming soon". */
const OLDER=[["🧲","Physics","भौतिक विज्ञान"],["⚗️","Chemistry","रसायन विज्ञान"],["🧬","Biology","जीव विज्ञान"],["📐","Maths","गणित"],["🔤","English","अंग्रेज़ी"]];
const BOARD={"class-x":["Class 10",[["🔬","Science","विज्ञान","class-ten"],["📐","Maths","गणित"],["🗺️","Social science","सामाजिक विज्ञान"],["✍️","Hindi","हिंदी"],["🔤","English","अंग्रेज़ी"]]],"class-xi":["Class 11",OLDER],"class-xii":["Class 12",OLDER]};
const MARKS={"ssc-gd":["🧮","🧩","🌍","✍️"]},lecs=n=>hindi?`${n} लेक्चर`:`${n} lecture${n===1?"":"s"}`,byId=x=>root.SmartCourses.find(c=>c.id===x);
function picking(on){$("tool-form").classList.toggle("ln-pick",on);}
function heading(t){document.querySelector("main h1").textContent=t;}
/* One item of a list: a tile or a row, always with a picture. Without an address it is not ready. */
function item(cls,mark,name,small,to){const b=node(to?"a":"span",cls),i=node("span","",mark);i.setAttribute("aria-hidden","true");b.append(i,node("b","",name));if(small)b.append(node("small","",small));if(to){b.href=to;if(to[0]==="#")b.addEventListener("click",()=>trail.push(root.location.hash.slice(1)));}return b;}
/* What an address shows: [heading, items, as rows?]; null = it is a lecture. A subject is "course.2"; a course with one step less opens its rows directly. */
function list(id){const L=hindi?1:0,soon=H("Coming soon","जल्द आएगा"),tile=(...x)=>item("ln-tile",...x),row=(...x)=>item("ln-row",...x),tests=`${hindi?"/hi":""}/tools/mock-test/`;
 const all=c=>c.subjects.reduce((n,s)=>n+s.chapters.filter(ready).length,0),courseTile=c=>tile(c.icon,c.name[L],lecs(all(c)),"#"+c.id);
 if(!id)return [H("Video lectures","वीडियो लेक्चर"),root.SmartCourses.map(courseTile)];
 if(id==="board")return [H("Class 10-12, CBSE board","10-12 CBSE बोर्ड"),Object.entries(BOARD).map(([to,[name]])=>tile(name.slice(6),name,"","#"+to))];
 if(BOARD[id])return [BOARD[id][0],BOARD[id][1].map(([i,en,hn,to])=>tile(i,H(en,hn),to?lecs(all(byId(to))):soon,to&&"#"+to))];
 if(id==="prep"){const c=byId("ssc-gd");return [H("Exam preparation","परीक्षा की तैयारी"),[courseTile(c),...c.subjects.map((s,i)=>tile(MARKS["ssc-gd"][i],s.name[L],lecs(s.chapters.filter(ready).length),`#ssc-gd.${i+1}`)),tile("📝",H("Mock tests","मॉक टेस्ट"),"",tests),tile("📰",H("Current affairs","करंट अफेयर्स"),"",tests+"#week"),tile("🔁",H("Revise mistakes","गलतियां दोहराएं"),"",tests+"#wrong")]];}
 const [cid,n]=id.split("."),c=byId(cid);if(!c)return null;const bare=t=>t.replace(/^\d+\. /,"");
 if(!n||!c.subjects[n-1])return [c.name[L],[...c.subjects.map((s,i)=>row((MARKS[cid]||[])[i]||ready(s.chapters.find(ready)).icon,s.name[L],lecs(s.chapters.filter(ready).length),`#${cid}.${i+1}`)),...(c.soon||[]).map((s,i)=>row("🔒",`${c.subjects.length+i+1}. ${s[L]}`,soon))],true];
 const s=c.subjects[n-1];return [bare(s.name[L]),s.chapters.map((k,i)=>{const l=ready(k);return row(l?l.icon:"📰",`${i+1}. ${l&&!hindi?l.en:k[1]}`,l||k[2]?"":soon,k[2]?`${hindi?"/hi":""}/tools/${k[2]}`:l&&"#"+k[0]);}),true];}
/* Shows a list and nothing else. */
let trail=[]; /* the lists passed on the way here, for Back */
function pick([name,items,rows]){halt();lesson=null;$("result").replaceChildren();$("status").textContent="";heading(name);$("ln-courses").className="full "+(rows?"ln-rows":"mt-icons");$("ln-courses").replaceChildren(...items);picking(true);}
/* The list one step up; "" is all lectures, null the home page. */
function up(id){const [cid,n]=id.split(".");if(n)return cid;if(BOARD[id])return "board";if(id==="class-ten")return "class-x";if(!id||list(id))return null;locate(id);return `${course.id}.${subject+1}`;}
function route(id){const l=list(id);if(l)pick(l);else open(id);}
function choose(id){trail.push(root.location.hash.slice(1));history.pushState(null,"","#"+id);open(id);root.scrollTo(0,0);}
/* The course and subject a chapter belongs to; the open course first. */
function locate(id){for(const c of [course,...root.SmartCourses]){const i=c?c.subjects.findIndex(s=>s.chapters.some(k=>k[0]===id)):-1;if(i>=0){course=c;subject=i;return;}}}
function setup(){course=root.SmartCourses[0];
 const go=()=>ask($("ln-question").value);$("ln-askgo").addEventListener("click",go);$("ln-question").addEventListener("focus",()=>{if(playing){halt();waiting=true;}});$("ln-question").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();go();}});
 $("ln-play").addEventListener("click",()=>playing?halt():play());$("ln-prev").addEventListener("click",()=>move(-1));$("ln-next").addEventListener("click",()=>move(1));$("ln-speed").addEventListener("change",()=>{if(playing)play();});
 root.addEventListener("pagehide",halt);document.addEventListener("visibilitychange",()=>{if(document.hidden)halt();});if(synth&&synth.addEventListener)synth.addEventListener("voiceschanged",()=>{if(!playing&&voice())note();});
 /* Back goes one list up: the one we came from, else the one this belongs to, else the home page. */
 document.addEventListener("click",e=>{if(!e.target.closest(".back"))return;const to=trail.length?trail.pop():up(root.location.hash.slice(1));if(to===null)return;e.preventDefault();e.stopImmediatePropagation();history.pushState(null,"",root.location.pathname+(to?"#"+to:""));route(to);root.scrollTo(0,0);},true);
 root.addEventListener("popstate",()=>{if(trail[trail.length-1]===root.location.hash.slice(1))trail.pop();});
 const at=()=>{route(root.location.hash.slice(1));root.scrollTo(0,0);};root.addEventListener("hashchange",at);at();}
/* "Ask the teacher": the part of a chapter that fits the question best, found on this device (teacher.js). */
function read(lines){halt();const v=voice();if(v===false){note(noVoice());return;}synth.cancel();for(const t of lines){const u=new root.SpeechSynthesisUtterance(root.SmartLessons.spoken(t));u.lang="hi-IN";if(v)u.voice=v;u.rate=Number($("ln-speed").value);synth.speak(u);}}
let waiting=false; /* the lecture stopped for a question */
function ask(q){const box=$("ln-answer"),more=[];if(waiting){const on=node("button","button","▶ लेक्चर आगे चलाओ");on.type="button";on.addEventListener("click",()=>{play();document.querySelector(".ln-stage").scrollIntoView({block:"start"});});more.push(on);}if(!q.trim()){$("ln-question").focus();return;}const a=root.SmartTeacher.answer(q,root.SmartLessons.LESSONS);
 if(!a){box.replaceChildren(node("p","","इसका जवाब अभी मेरे अध्यायों में नहीं है। सवाल को छोटे और आसान शब्दों में लिखकर देखो।"),...more);return;}
 const lines=a.sum||a.part.lines,listen=node("button","button","🔊 जवाब सुनो");listen.type="button";listen.addEventListener("click",()=>read(lines));const out=[node("h4","",a.sum?"हिसाब":a.part.title)];if(a.part&&a.part.board)out.push(board(a.part.board));out.push(...lines.map(t=>node("p","",root.SmartLessons.shown(t))),listen);
 for(const l of a.lessons||[]){const b=node("button","ln-more",`${l.icon} पूरा अध्याय: ${l.name}`);b.type="button";b.addEventListener("click",()=>choose(l.id));out.push(b);}
 box.replaceChildren(...out,...more);}
/* Marks the questions; returns [right, total, unanswered]. */
function check(){halt();if(!lesson)return [0,0,0];let right=0,left=0;quiz.forEach((q,i)=>{const f=$("ln-quiz").querySelectorAll("fieldset")[i],r=f.querySelector("input:checked"),why=f.querySelector(".ln-why");if(!r)left++;const ok=!!r&&r.value===q.right;if(ok)right++;f.classList.toggle("good",ok);f.classList.toggle("bad",!ok);why.hidden=false;why.textContent=(ok?"✅ सही! ":r?"❌ ":"⏺ ")+`सही जवाब: ${q.right}। ${q.why}`;});return [right,quiz.length,left];}
root.SmartLearn={markup,setup,check,route};
})(globalThis);
