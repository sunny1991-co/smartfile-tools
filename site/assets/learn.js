/* The "learn" page: a lesson shown as pictures and read aloud line by line with the phone's or browser's own Hindi voice
   (speechSynthesis). Without a Hindi voice the lines move on by themselves, silently. Nothing is recorded or saved. */
(function(root){
"use strict";
const $=id=>document.getElementById(id),synth=root.speechSynthesis;
let hindi=true,lesson=null,part=0,row=0,playing=false,turn=0,timer=0,current=null,quiz=[];
const H=(e,h)=>hindi?h:e;
const isHindi=v=>/^hi([-_]|$)/i.test(v.lang||"");
/* The voice to use; null = let the phone choose (its list is not ready); false = there is no Hindi voice. */
function voice(){if(!synth||!root.SpeechSynthesisUtterance)return false;const all=synth.getVoices();if(!all.length)return null;const hi=all.filter(isHindi);return hi.find(v=>v.localService)||hi[0]||false;}
function markup(h){hindi=h;return `<h3 class="full ln-step">${H("1. Choose a subject","1. विषय चुनो")}</h3><div class="full ln-subjects" id="ln-subjects" role="group" aria-label="${H("Subject","विषय")}"></div>
<h3 class="full ln-step">${H("2. Choose a chapter","2. अध्याय चुनो")}</h3><div class="full ln-topics" id="ln-topics" role="group" aria-label="${H("Chapter","अध्याय")}"></div>
<section class="full ln-stage" aria-label="${H("Lesson","पाठ")}"><p class="ln-pos" id="ln-pos"></p><div class="ln-picture" id="ln-picture" lang="hi"></div><div class="ln-bar"><progress id="ln-progress" value="0" max="24" aria-label="${H("Lesson progress","पाठ कितना हुआ")}"></progress></div><p class="ln-caption" id="ln-caption" lang="hi"></p></section>
<div class="full ln-controls"><button type="button" id="ln-prev">◀ ${H("Back","पीछे")}</button><button type="button" class="button" id="ln-play"></button><button type="button" id="ln-next">${H("Next","आगे")} ▶</button></div>
<label class="full ln-speed">${H("Voice speed","आवाज़ की रफ्तार")}<select id="ln-speed"><option value="0.75">${H("Slow","धीमी")}</option><option value="0.95" selected>${H("Normal","सामान्य")}</option><option value="1.2">${H("Fast","तेज़")}</option></select></label>
<p class="full form-note" id="ln-note" role="status"></p>
<section class="full ln-text"><h3 id="ln-title" lang="hi"></h3><ol id="ln-lines" lang="hi"></ol></section>
<section class="full ln-points"><h3>${H("Remember","याद रखो")}</h3><ul id="ln-points" lang="hi"></ul><p id="ln-trick" lang="hi"></p></section>
<section class="full" id="ln-quiz" lang="hi"></section>`;}
function note(t=""){$("ln-note").textContent=t;}
function noVoice(){return H("No Hindi voice was found on this device, so the lesson runs without sound. On Android: Settings → search “Text-to-speech” → Google → install Hindi, then open this page again.","इस फोन या ब्राउज़र में हिंदी आवाज़ नहीं मिली, इसलिए पाठ बिना आवाज़ चलेगा। Android में: सेटिंग्स → “Text-to-speech” खोजें → Google → हिंदी आवाज़ इंस्टॉल करें, फिर यह पेज दोबारा खोलें।");}
function button(){$("ln-play").textContent=playing?`⏸ ${H("Stop","रोकें")}`:`🔊 ${H("Listen","सुनो")}`;$("ln-play").setAttribute("aria-pressed",String(playing));document.querySelector(".ln-stage").classList.toggle("playing",playing);}
function mark(){const p=lesson.parts[part];$("ln-progress").max=lesson.parts.reduce((s,x)=>s+x.lines.length,0);$("ln-progress").value=lesson.parts.slice(0,part).reduce((s,x)=>s+x.lines.length,0)+row+1;$("ln-caption").textContent=root.SmartLessons.shown(p.lines[row]);[...$("ln-lines").children].forEach((x,i)=>{x.classList.toggle("on",i===row);if(i===row)x.setAttribute("aria-current","true");else x.removeAttribute("aria-current");});}
function show(){const p=lesson.parts[part],n=lesson.parts.length,S=root.SmartLessons;$("ln-pos").textContent=`${H("Part","हिस्सा")} ${part+1}/${n} · ${lesson.name}`;$("ln-picture").innerHTML=`<svg viewBox="0 0 400 225" role="img" aria-label="${p.title}">${p.art()}</svg>`;$("ln-title").textContent=p.title;
 $("ln-lines").replaceChildren(...p.lines.map((t,i)=>{const li=document.createElement("li"),b=document.createElement("button");b.type="button";b.textContent=S.shown(t);b.addEventListener("click",()=>{halt();row=i;mark();play();});li.append(b);return li;}));
 $("ln-prev").disabled=part===0;$("ln-next").disabled=part===n-1;mark();}
function halt(){turn++;clearTimeout(timer);if(playing&&synth)synth.cancel();current=null;playing=false;button();}
function forward(mine){if(mine!==turn)return;const p=lesson.parts[part];if(row<p.lines.length-1){row++;mark();}else if(part<lesson.parts.length-1){part++;row=0;show();}else{halt();part=0;row=0;show();note(H("Lesson finished. Now try the questions below.","पाठ पूरा हुआ। अब नीचे के सवाल करके देखो।"));return;}say(mine);}
function silent(mine){timer=setTimeout(()=>forward(mine),1600+lesson.parts[part].lines[row].length*65/Number($("ln-speed").value));}
let mute=false;
function say(mine){if(mine!==turn)return;const v=voice();if(v===false||mute){note(noVoice());silent(mine);return;}
 const u=new root.SpeechSynthesisUtterance(root.SmartLessons.spoken(lesson.parts[part].lines[row]));current=u;u.lang="hi-IN";if(v)u.voice=v;u.rate=Number($("ln-speed").value);let begun=false,over=false;
 const quiet=()=>{if(over||mine!==turn)return;over=true;mute=true;synth.cancel();note(noVoice());silent(mine);};
 clearTimeout(timer);timer=setTimeout(()=>{if(!begun)quiet();},6000);
 u.onstart=()=>{begun=true;clearTimeout(timer);};
 u.onend=()=>{if(over||mine!==turn)return;over=true;clearTimeout(timer);timer=setTimeout(()=>forward(mine),350);};
 u.onerror=quiet;synth.speak(u);}
function play(){halt();mute=false;note();playing=true;button();if(synth)synth.cancel();say(++turn);}
function move(step){const was=playing;halt();part=Math.max(0,Math.min(lesson.parts.length-1,part+step));row=0;show();if(was)play();}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function questions(){quiz=lesson.quiz.map(q=>({q:q[0],right:q[1],why:q[5],options:shuffle(q.slice(1,5))}));const make=(n,t,c)=>{const e=document.createElement(n);if(t)e.textContent=t;if(c)e.className=c;return e;};
 const title=make("h3",H("Check yourself","अब तुम बताओ"));title.lang=hindi?"hi":"en";
 $("ln-quiz").replaceChildren(title,...quiz.map((q,i)=>{const f=make("fieldset","","ln-q");f.append(make("legend",`${i+1}. ${q.q}`));for(const o of q.options){const l=make("label"),r=make("input");r.type="radio";r.name=`ln-q${i}`;r.value=o;l.append(r,make("span",o));f.append(l);}const why=make("p","","ln-why");why.hidden=true;f.append(why);return f;}));}
function open(id,focus){halt();lesson=root.SmartLessons.LESSONS.find(l=>l.id===id)||root.SmartLessons.LESSONS[0];part=0;row=0;note(voice()===false?noVoice():"");chapters();
 $("ln-points").replaceChildren(...lesson.points.map(t=>{const li=document.createElement("li");li.textContent=t;return li;}));$("ln-trick").textContent=`🧠 ${lesson.trick}`;$("result").replaceChildren();$("status").textContent="";show();questions();button();if(focus)document.querySelector(".ln-stage").scrollIntoView({block:"start"});}
/* The chapters of the open lesson's subject, by number and name. */
function chapters(){for(const b of $("ln-subjects").children)b.setAttribute("aria-pressed",String(b.dataset.subject===lesson.subject));
 $("ln-topics").replaceChildren(...root.SmartLessons.LESSONS.filter(l=>l.subject===lesson.subject).map((l,k)=>tile(l.icon,hindi?l.name:l.en,`${H("Chapter","अध्याय")} ${k+1}`,b=>{b.dataset.topic=l.id;b.setAttribute("aria-pressed",String(l.id===lesson.id));},()=>choose(l.id,true))));}
function tile(icon,name,small,prepare,click){const b=document.createElement("button"),i=document.createElement("span"),n=document.createElement("b"),s=document.createElement("small");b.type="button";i.textContent=icon;i.setAttribute("aria-hidden","true");n.textContent=name;s.textContent=small;b.append(i,s,n);prepare(b);b.addEventListener("click",click);return b;}
function choose(id,scroll){open(id,scroll);history.replaceState(null,"","#"+id);}
function setup(){$("ln-subjects").replaceChildren(...root.SmartLessons.SUBJECTS.map(([id,en,icon])=>{const own=root.SmartLessons.LESSONS.filter(l=>l.subject===id);return tile(icon,hindi?id:en,hindi?`${own.length} अध्याय`:`${own.length} chapter${own.length>1?"s":""}`,b=>{b.dataset.subject=id;},()=>choose(own[0].id,false));}));
 $("ln-play").addEventListener("click",()=>playing?halt():play());$("ln-prev").addEventListener("click",()=>move(-1));$("ln-next").addEventListener("click",()=>move(1));$("ln-speed").addEventListener("change",()=>{if(playing)play();});
 root.addEventListener("pagehide",halt);document.addEventListener("visibilitychange",()=>{if(document.hidden)halt();});if(synth&&synth.addEventListener)synth.addEventListener("voiceschanged",()=>{if(!playing&&voice())note();});
 open(root.location.hash.slice(1),false);}
/* Marks the questions; returns [right, total, unanswered]. */
function check(){halt();let right=0,left=0;quiz.forEach((q,i)=>{const f=$("ln-quiz").querySelectorAll("fieldset")[i],r=f.querySelector("input:checked"),why=f.querySelector(".ln-why");if(!r)left++;const ok=!!r&&r.value===q.right;if(ok)right++;f.classList.toggle("good",ok);f.classList.toggle("bad",!ok);why.hidden=false;why.textContent=(ok?"✅ सही! ":r?"❌ ":"⏺ ")+`सही जवाब: ${q.right}। ${q.why}`;});return [right,quiz.length,left];}
root.SmartLearn={markup,setup,check};
})(globalThis);
