/* Mock test: exam MCQs from the Exam Pathshala question bank (the owner-approved questions of the daily quiz).
   Picks a test, scores it (optional negative marking) and keeps the history on this device only. */
(function(root){
"use strict";
const SUBJECTS=["ca","gk","computer","science","math","reasoning"];
const HISTORY_KEY="exam-adda-mock-test-v1";
/* The bank, checked again here: a bad item is skipped, never shown. */
const MAX_DAYS=366;
function clean(raw){const out={subjects:{},updated:"",days:[]};if(!raw||typeof raw!=="object"||!Array.isArray(raw.days))return out;const str=(x,n)=>typeof x==="string"?x.slice(0,n):"";
for(const k of SUBJECTS)out.subjects[k]=str(raw.subjects&&raw.subjects[k],40)||k;out.updated=/^\d{4}-\d\d-\d\d$/.test(raw.updated)?raw.updated:"";const seen=new Set();
for(const d of raw.days.slice(0,MAX_DAYS)){if(!d||!/^\d{4}-\d\d-\d\d$/.test(d.date))continue;const day={date:d.date,topics:{},questions:[]};
for(const k of SUBJECTS){const t=d.topics&&d.topics[k];if(t&&typeof t==="object")day.topics[k]=lessonOf(t);}
for(const q of Array.isArray(d.questions)?d.questions:[]){if(!q||!SUBJECTS.includes(q.s)||typeof q.q!=="string"||!q.q.trim()||!Array.isArray(q.o)||q.o.length!==4||!q.o.every(o=>typeof o==="string"&&o.trim())||!Number.isInteger(q.a)||q.a<0||q.a>3)continue;const id=str(q.id,20)||(d.date+"-"+day.questions.length);if(seen.has(id))continue;seen.add(id);
const item={id,s:q.s,q:q.q.slice(0,400),o:q.o.map(o=>o.slice(0,120)),a:q.a,e:str(q.e,400),t:str(q.t,80),h:str(q.h,200),date:d.date};if(q.src&&typeof q.src.url==="string"&&/^https:\/\/[^\s"<>]+$/.test(q.src.url))item.src={name:str(q.src.name,60),url:q.src.url.slice(0,500)};day.questions.push(item);}
if(day.questions.length)out.days.push(day);}
out.days.sort((a,b)=>a.date<b.date?1:-1);return out;}
/* The bank's store: a downloaded bank added to the kept one. Whole days for 60 days, then only their current affairs, up to a year. */
function merge(old,now){const days=new Map();for(const b of [old,now])for(const d of b&&Array.isArray(b.days)?b.days:[])days.set(d.date,d);const list=[...days.values()].sort((a,b)=>a.date<b.date?1:-1).slice(0,MAX_DAYS);return{...old,...now,days:list.map((d,i)=>i<60?d:{date:d.date,topics:{},questions:d.questions.filter(q=>q.s==="ca")}).filter(d=>d.questions.length)};}
function bank(){return clean(root.ExamAddaQuizBank);}
function all(b){return b.days.flatMap(d=>d.questions);}
/* A topic's checked facts (up to 12) and, for each, the same made easy ("" when none). */
function lessonOf(t){const L=Array.isArray(t.lesson)?t.lesson:[],E=Array.isArray(t.easy)?t.easy:[],lesson=[],easy=[];L.forEach((x,i)=>{if(typeof x!=="string"||!x.trim()||lesson.length>=12)return;lesson.push(x.slice(0,300));easy.push(typeof E[i]==="string"?E[i].slice(0,300):"");});return{name:typeof t.name==="string"?t.name.slice(0,80):"",lesson,easy};}
/* Topics with questions, newest first: [{subject, name, date, lesson, easy, count}]. */
function topics(b){const map=new Map();for(const d of b.days)for(const q of d.questions){if(!q.t)continue;const key=q.s+"|"+q.t;if(!map.has(key)){const t=d.topics[q.s];map.set(key,{subject:q.s,name:q.t,date:d.date,lesson:t&&t.name===q.t?t.lesson:[],easy:t&&t.name===q.t?t.easy:[],count:0});}map.get(key).count++;}return [...map.values()];}
/* Current affairs of the last 7, 30 or 365 days, counted back from the newest day in the bank. */
const RANGES={week:7,month:30,year:365};
function affairs(b,range){const top=b.days[0];if(!top)return [];const from=new Date(Date.parse(top.date)-((RANGES[range]||7)-1)*864e5).toISOString().slice(0,10);return b.days.filter(d=>d.date>=from).flatMap(d=>d.questions.filter(q=>q.s==="ca"));}
/* Questions never shown on this device first, then the ones shown longest ago (seen: ids, oldest first). */
function fresh(list,seen){const at=new Map((seen||[]).map((id,i)=>[id,i]));return list.slice().sort((x,y)=>(at.has(x.id)?at.get(x.id):-1)-(at.has(y.id)?at.get(y.id):-1));}
/* Remembers the questions of a started test. Made questions (g:…) are new every time, so they are not kept. */
function see(store,questions){const h=load(store),ids=questions.map(q=>q.id).filter(id=>!id.startsWith("g:")),now=new Set(ids);h.seen=[...h.seen.filter(id=>!now.has(id)),...now].slice(-6000);try{store.setItem(HISTORY_KEY,JSON.stringify(h));}catch(e){}return h;}
/* Seeded shuffle (the same test for the same seed). */
function shuffle(list,seed){let s=0;for(const c of String(seed))s=(s*31+c.charCodeAt(0))>>>0;const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
/* mode: today (the newest day, all subjects in order), week, month, year (current affairs), subject, topic, wrong (questions you got wrong before).
   extra: more questions for subject and wrong, from the exam paper bank (papers.js). */
function pick(b,opt){opt=opt||{};const count=Math.max(1,Math.min(300,Number(opt.count)||20)),seed=opt.seed||Date.now();let list=[],lesson=[],title="";const known=new Set(),pool=[...all(b),...(Array.isArray(opt.extra)?opt.extra:[])].filter(q=>!known.has(q.id)&&known.add(q.id));
if(opt.mode==="today"){const d=b.days[0];if(d){list=SUBJECTS.flatMap(k=>d.questions.filter(q=>q.s===k));title=d.date;}return{questions:list.slice(0,count),lesson:[],title};}
if(RANGES[opt.mode])list=shuffle(affairs(b,opt.mode),seed);
else if(opt.mode==="subject")list=shuffle(pool.filter(q=>q.s===opt.subject),seed);
else if(opt.mode==="topic"){const [s,name]=String(opt.topic||"").split("|");list=shuffle(all(b).filter(q=>q.s===s&&q.t===name),seed);const t=topics(b).find(x=>x.subject===s&&x.name===name);lesson=t?t.lesson:[];title=name||"";}
else if(opt.mode==="wrong"){const ids=new Set(opt.wrong||[]);list=shuffle(pool.filter(q=>ids.has(q.id)),seed);}
if(opt.seen&&opt.mode!=="wrong")list=fresh(list,opt.seen);
return{questions:list.slice(0,count),lesson,title};}
/* answers: index per question (0-3) or -1/undefined for skipped. negative: marks taken for a wrong answer (0, 0.25, 0.33, 0.5).
   mark: marks of a right answer (1). A question of an exam paper has sec, its section's number: bySection;
   its own neg, when its part of the paper has another rule than the rest. */
function score(questions,answers,negative,mark){const each=Number(mark)>0?Number(mark):1;const neg=[0,0.25,1/3,0.5].reduce((best,x)=>Math.abs(x-negative)<Math.abs(best-negative)?x:best,0);let correct=0,wrong=0,skipped=0,lost=0;const bySubject={},bySection={},byTopic={},review=[];
questions.forEach((q,i)=>{const a=Number.isInteger(answers[i])&&answers[i]>=0&&answers[i]<4?answers[i]:-1,ok=a===q.a,s=bySubject[q.s]||(bySubject[q.s]={correct:0,wrong:0,skipped:0}),c=Number.isInteger(q.sec)?bySection[q.sec]||(bySection[q.sec]={correct:0,wrong:0,skipped:0,lost:0}):{};const tk=q.s+"|"+(q.t||""),t=byTopic[tk]||(byTopic[tk]={subject:q.s,name:q.t||"",correct:0,total:0});t.total++;
if(a<0){skipped++;s.skipped++;c.skipped++;}else if(ok){correct++;s.correct++;c.correct++;t.correct++;}else{wrong++;s.wrong++;c.wrong++;const off=Number.isFinite(q.neg)?q.neg:neg;lost+=off;c.lost+=off;}review.push({q,chosen:a,ok});});
const max=questions.length*each,marks=Math.round((correct*each-lost)*100)/100,attempted=correct+wrong;return{total:questions.length,correct,wrong,skipped,marks,max,mark:each,negative:neg,accuracy:attempted?Math.round(1000*correct/attempted)/10:0,percent:questions.length?Math.round(1000*Math.max(0,marks)/max)/10:0,bySubject,bySection,byTopic,review};}
/* History on this device only (localStorage): the last 30 tests, and the questions to revise (wrong or skipped, until answered right). */
function load(store){try{const h=JSON.parse(store.getItem(HISTORY_KEY)||"{}");return{tests:Array.isArray(h.tests)?h.tests.slice(-30):[],wrong:Array.isArray(h.wrong)?h.wrong.filter(x=>typeof x==="string").slice(-300):[],seen:Array.isArray(h.seen)?h.seen.filter(x=>typeof x==="string").slice(-6000):[]};}catch(e){return{tests:[],wrong:[],seen:[]};}}
function record(store,result,label,when){const h=load(store),wrong=new Set(h.wrong);for(const r of result.review){if(r.ok)wrong.delete(r.q.id);else wrong.add(r.q.id);}
h.tests.push({when:when||new Date().toISOString().slice(0,16).replace("T"," "),label:String(label||"").slice(0,80),total:result.total,correct:result.correct,wrong:result.wrong,marks:result.marks,max:result.max});h.tests=h.tests.slice(-30);h.wrong=[...wrong].slice(-300);try{store.setItem(HISTORY_KEY,JSON.stringify(h));}catch(e){}return h;}
function forget(store){try{store.removeItem(HISTORY_KEY);}catch(e){}}
/* Topics to revise: under 60% right in this test. */
function weak(result){return Object.values(result.byTopic).filter(t=>t.name&&t.total>=1&&t.correct/t.total<0.6).sort((a,b)=>a.correct/a.total-b.correct/b.total);}
root.SmartMock={SUBJECTS,HISTORY_KEY,clean,bank,all,topics,affairs,fresh,see,merge,shuffle,pick,score,load,record,forget,weak};
if(typeof module==="object"&&module.exports)module.exports=root.SmartMock;
})(typeof globalThis!=="undefined"?globalThis:this);
