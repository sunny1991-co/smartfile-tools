/* The lessons: complete, no repeated or missing options, and every line readable by a Hindi voice. */
const assert=require('node:assert/strict');
const COURSES=require('../site/assets/courses.js');
const {LESSONS,spoken,shown}=require('../site/assets/lessons.js');
LESSONS.push(...require('../scripts/chapters.cjs').build());
assert.equal(new Set(LESSONS.map(l=>l.id)).size,LESSONS.length);let lines=0,asked=0;
const listed=new Set();for(const c of COURSES){const ids=c.subjects.flatMap(s=>s.chapters.map(k=>k[0]));assert.equal(new Set(ids).size,ids.length,c.id);ids.forEach(i=>listed.add(i));for(const s of c.subjects)assert(s.name.length===2&&s.chapters.every(k=>(k.length===2||k.length===3)&&k[1]));}
for(const l of LESSONS)assert(listed.has(l.id),l.id+' is in no course');
// No chapter is left without a text (or a page to open).
for(const c of COURSES)for(const s of c.subjects)for(const k of s.chapters)assert(k[2]||LESSONS.some(l=>l.id===k[0]),'no text yet: '+k[0]);
for(const l of LESSONS){
 assert.match(l.id,/^[a-z-]+$/);for(const k of ['name','en','icon','trick'])assert(l[k],l.id+' '+k);assert(l.subject||l.book,l.id+' subject');
 const own=!!l.parts[0].art,deep=l.parts.length===8; // a deep lecture: 8 parts of 6 lines, 5 questions, and the child is asked to think
 if(deep)assert(l.parts.flatMap(p=>p.lines).filter(t=>t.startsWith('सोचकर बताओ')).length>=1,l.id+' asks nothing');assert(deep||own?l.parts.length===(deep?8:6):l.parts.length===4||l.parts.length===6,l.id+' '+l.parts.length);if(own)assert(l.points.length>=5);assert.equal(l.quiz.length,own||deep?5:3,l.id);
 for(const p of l.parts){
  assert(p.title&&!/["<>&]/.test(p.title));if(p.board){const items=p.board.slice(2).split(p.board[0]==='f'?'>':';');assert(items.length<=8&&items.every(x=>x.trim()),l.id+' '+p.title);if(p.board[0]==='r')for(const x of items)assert(/^(\S|.+?\S)=\S/.test(x.trim()),l.id+': '+x);}
  const art=p.art?p.art():'';assert(!/undefined|NaN|style=|<script/.test(art),p.title);
  // Every opened tag is closed.
  let depth=0;for(const [,close,self] of art.matchAll(/<(\/?)[a-z]+[^>]*?(\/?)>/g)){if(close)depth--;else if(!self)depth++;assert(depth>=0);}assert.equal(depth,0,p.title);
  assert.equal(p.lines.length,deep?6:p.art?4:3,l.id+' '+p.title);
  for(const t of p.lines){lines++;const s=spoken(t);assert(!/[\[\]|]/.test(shown(t)+s),t);assert(!/[=×÷→\/%–−+₹]|\b1[1-9]\d\d\b/.test(s),'not speakable: '+s);assert(s.length<=130,'too long for one breath: '+s);assert(/[।?!]$/.test(t),t);}
 }
 for(const q of l.quiz){asked++;assert.equal(q.length,6,q[0]);assert(q.every(Boolean));assert.equal(new Set(q.slice(1,5)).size,4,q[0]);}
}
// "Ask the teacher": real questions, in Hindi and in Roman letters, open the right chapter; nonsense gets no answer.
const T=require('../site/assets/teacher.js');
for(const [q,id] of [['संधि क्या है','sandhi'],['sandhi kya hai','sandhi'],['samas kise kahte hain','samas'],['ताजमहल किसने बनवाया','mughal'],['taj mahal kisne banvaya','mughal'],['विटामिन C की कमी से क्या होता है','diseases'],['vitamin ki kami','diseases'],['malaria kaise hota hai','diseases'],['औसत कैसे निकालें','average'],['akbar kaun tha','mughal'],['ashok','national-symbols'],['email kaise bheje','computer-internet'],['password kaisa rakhe','computer-safety'],['samvidhan kisne likha','constitution'],['copy paste kaise kare','computer-keyboard'],['input device','computer-parts'],['operating system','computer-windows'],['sangya kise kahte hai','sangya-sarvanam'],['umar wale sawal','ages'],['byaj ka formula','interest'],['interview me kya pahne','dress'],['dar lagta hai interview me','nervous'],['a an the kab lagta hai','en-articles'],['error kaise pakde','en-errors'],['dengue','diseases'],['aankh','human-body'],['olympics','sports'],['shivaji','mughal'],['RAM kya hai','computer-memory'],['computer kya hai','computer-intro'],['AI kya hai','ai-what'],['एआई क्या है','ai-what'],['IP address kya hai','computer-network'],['upi pin kab lagta hai','digital-services'],['python kya hai','python-first'],['कुतुब मीनार किसने बनवाई','delhi-sultanate'],['संविधान कब लागू हुआ','constitution'],['photosynthesis','plant-food'],['असम की राजधानी','states-capitals'],['godan kisne likha','books-authors'],['rashtriya pashu kaun hai','national-symbols'],['teacher day kab hai','important-days'],['apna parichay kaise de','introduce'],['ghabrahat kaise kam kare','nervous'],['पानी के पर्यायवाची','paryayvachi'],['dandi march kab hua','freedom-struggle'],['lal kila kisne banaya','mughal'],['byaj kaise nikale','interest'],['FIR kya hai','law-fir'],['murder ki dhara','law-body'],['pocso kya hai','law-children'],['पॉक्सो क्या है','law-children'],['RTI ka jawab kitne din me','law-citizen'],['RTI kya hai','law-citizen'],['ज़मानत क्या होती है','law-arrest'],['dahej ki saza','law-family'],['डकैती और लूट में फर्क','law-property'],['hansi kab bana','hr-intro'],['tense kya hai','en-tense'],['noun kya hota hai','en-speech'],['passive voice kaise banaye','en-voice'],['cloze test kaise kare','en-reading']]){const a=T.answer(q,LESSONS);assert(a&&a.lessons[0].id===id,q+' → '+(a?a.lessons.map(l=>l.id)+' '+a.part.title:'none'));}
for(const q of ['क्या है','zxqv blorp','बिरयानी बनाने की विधि'])assert.equal(T.answer(q,LESSONS),null,q);
assert.equal(T.answer('200 का 15%').sum[2],'जवाब 30 है।');assert.equal(T.answer('200 ka 15%').sum[2],'जवाब 30 है।');assert.match(T.answer('12 x 5 kitna hota hai').sum[0],/= 60।/);assert.match(T.answer('5/0').sum[0],/भाग नहीं/);
console.log(`PASS ${LESSONS.length} lessons, ${lines} spoken lines, ${asked} questions`);
/* Recordings: every part of a recorded chapter has a file for every line. */
{const fs=require('node:fs'),assert=require('node:assert/strict');require('../site/assets/lesson-voice.js');const all=[...LESSONS,...require('../scripts/chapters.cjs').read()];
for(const [id,parts] of Object.entries(globalThis.SmartLessonVoice)){const l=all.find(l=>l.id===id);assert.ok(l,id);assert.equal(parts.length,l.parts.length,id);parts.forEach(([v,n],i)=>{assert.equal(n,l.parts[i].lines.length,id+(i+1));for(let j=1;j<=n;j++)assert.ok(fs.statSync(`${__dirname}/../site/assets/voice/${id}-${i+1}-${j}.mp3`).size>4e3,`${id}-${i+1}-${j}`);});}
console.log('PASS recorded chapters: '+Object.keys(globalThis.SmartLessonVoice).length);}
