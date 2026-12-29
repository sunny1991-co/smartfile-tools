/* Exam papers: patterns, no repeated questions, valid options, and maths/reasoning answers worked out again here. */
const assert=require('node:assert/strict');
globalThis.ExamAddaPaperBank=(q=>q.withLessons(q.paperBank()))(require('../scripts/quiz-bank.cjs'));
globalThis.ExamSchoolBank=require('../scripts/quiz-bank.cjs').schoolBank();
const E=require('../site/assets/papers.js'),M=require('../site/assets/mocktest.js');
const shape=Object.fromEntries(E.EXAMS.map(x=>[x.id,[E.total(x),x.min,x.mark,+x.neg.toFixed(2)]]));
assert.deepEqual(shape,{'rrb-ntpc':[100,90,1,.33],'rrb-group-d':[100,90,1,.33],'rrb-alp':[75,60,1,.33],'rpf-constable':[120,90,1,.33],'up-police-constable':[150,120,2,0],'up-police-si':[160,120,2.5,0],'delhi-police-constable':[100,90,1,.25],'bihar-police-constable':[100,120,1,0],'ssc-gd':[80,60,2,.25],'ssc-cgl':[100,60,2,.5],'ssc-chsl':[100,60,2,.5],'ssc-mts':[90,90,3,1],
 'ib-security-assistant':[100,60,1,.25],'ib-mts':[100,60,1,.25],'upsssc-pet':[100,120,1,.25],'bssc-inter':[150,135,4,1],'mp-police-constable':[100,120,1,0],'rajasthan-police-constable':[150,120,1,.25],'haryana-cet':[100,105,1,0]});
// Every exam sits in a state or central, and no group is empty.
for(const x of E.EXAMS)assert(E.GROUPS[x.group],x.id);for(const g of Object.keys(E.GROUPS))assert([...E.EXAMS,...E.SCHOOL].some(x=>x.group===g),g);
const text=p=>p.questions.map(q=>/^बाकी तीनों/.test(q.q)?q.q+q.o[q.a]:q.q);
const ca=Array.from({length:8},(_,i)=>({id:'ca'+i,s:'ca',q:'CA '+i,o:['1','2','3','4'],a:0,e:'',t:''}));
const valid=q=>{assert.equal(q.o.length,4);assert.equal(new Set(q.o).size,4,JSON.stringify(q));assert.ok(q.a>=0&&q.a<4);assert.ok(!/undefined|NaN|Infinity|\d\.\d{3}/.test(JSON.stringify([q.q,q.o,q.e])),JSON.stringify(q));};
let made=0;
for(const x of E.EXAMS){const seen=new Set();assert.ok(E.papers(x)>=4,x.id);
 for(let no=1;no<=E.papers(x);no++){const p=E.build(x.id,no,ca);made++;assert.equal(p.questions.length,E.total(x),x.id+no);
  assert.equal(new Set(p.questions.map(q=>q.id)).size,p.questions.length,'repeat in '+x.id+no);assert.equal(new Set(text(p)).size,p.questions.length,'same question twice in '+x.id+no);p.questions.forEach(valid);
  assert.deepEqual(E.build(x.id,no,ca).questions.map(q=>q.id+q.a),p.questions.map(q=>q.id+q.a));
  x.sections.forEach((s,i)=>assert.equal(p.questions.filter(q=>q.sec===i).length,Object.values(s.mix).reduce((a,b)=>a+b,0)));
  for(const q of p.questions)if(q.s!=='ca'&&!(q.s==='gk')){assert.ok(!seen.has(q.id),'shared '+q.q);seen.add(q.id);}
  for(const q of p.questions)if(q.s!=='ca')assert.deepEqual([E.find(q.id).q,E.find(q.id).a],[q.q,q.a]);}
 assert.equal(E.build(x.id,99,ca),null);}
assert.equal(E.find('g:math:constructor:1'),null);assert.equal(E.find('nope'),null);
// Every kind, many times: valid options, and the answer checked by a second method.
const num=s=>Number(String(s).replace(/[^\d.-]/g,''));let checked=0;const fresh={};
const again={
 bodmas:q=>Function('return '+q.q.replace(/ = \?/,'').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-'))(),
 symbols:q=>{const m=/तो (.*) = \?/.exec(q.q)[1];return Function('return '+m.replace(/×/g,'m').replace(/\+/g,'*').replace(/−/g,'+').replace(/m/g,'-'))();},
 si:q=>{const n=q.q.match(/\d+/g).map(Number);return q.q.includes('साधारण ब्याज क्या')?n[0]*n[1]*n[2]/100:q.q.includes('दर क्या')?n[2]*100/(n[0]*n[1]):n[2]*100/(n[0]*n[1]);},
 ci:q=>{const [p,r]=q.q.match(/\d+/g).map(Number),c=p*(1+r/100)**2-p;return Math.round(q.q.includes('अंतर')?c-2*p*r/100:c);},
 twodiscount:q=>{const [a,b]=q.q.match(/\d+/g).map(Number);return Math.round(100-(100-a)*(100-b)/100);},
 work:q=>{const n=q.q.match(/\d+/g).map(Number);return Math.round(q.q.includes('B अकेला')?1/(1/n[0]-1/n[1]):1/(1/n[0]+1/n[1]));},
 pipe:q=>{const n=q.q.match(/\d+/g).map(Number);return Math.round(1/(1/n[0]-1/n[1]));},
 train:q=>{const n=q.q.match(/\d+/g).map(Number);return Math.round(q.q.includes('प्लेटफॉर्म')?(n[0]+n[2])/(n[1]/3.6):q.q.includes('चाल कितनी')?n[0]/n[1]*3.6:n[0]/(n[1]/3.6));},
 election:q=>{const [w,m]=q.q.match(/\d+/g).map(Number);return Math.round(m/((2*w-100)/100));},
 clock:q=>{const n=q.q.match(/\d+/g).map(Number),h=n[0],m=n[1]||0,d=Math.abs((h*60+m)/2-6*m);return Math.min(d,360-d);},
 algebra:q=>{const n=q.q.match(/\d+/g).map(Number);if(q.q.includes('x² +')||q.q.includes('x³ +')){const k=n[1],x=(k+Math.sqrt(k*k-4))/2,p=q.q.includes('x³')?3:2;return Math.round(x**p+x**-p);}if(q.q.includes('ab =')){const s=n[0],p=n[1],d=Math.sqrt(s*s-4*p),a=(s+d)/2,b=(s-d)/2;return Math.round(a*a+b*b);}return (n[2]-n[1])/n[0];},
 codesum:q=>{const w=/तो ([A-Z]+) = \?/.exec(q.q)[1];return [...w].reduce((s,c)=>s+c.charCodeAt(0)-64,0);},
 ...Object.fromEntries(['table','graph'].map(k=>[k,q=>{const rows=q.q.split('\n').slice(1,-1).map(l=>[l.split(':')[0],Number(l.match(/\d+$/)[0])]),v=rows.map(x=>x[1]),of=n=>rows.findIndex(x=>x[0]===n),end=q.q.split('\n').at(-1),ans=q.o[q.a];if(/^सबसे/.test(end)){const w=end.includes('ज़्यादा')?Math.max(...v):Math.min(...v);assert.equal(v.filter(x=>x===w).length,1);assert.equal(v[of(ans)],w);return NaN;}const m=/^(\S+) और (\S+) में/.exec(end),sum=v.reduce((a,b)=>a+b);return m?Math.abs(v[of(m[1])]-v[of(m[2])]):end.includes('औसत')?sum/v.length:sum;}])),
 distance:q=>{const n=q.q.match(/\d+/g).map(Number);return Math.hypot(n[0],n[1]);}
};
for(const [s,kinds] of Object.entries(E.KINDS))for(const kind of Object.keys(kinds))for(let i=0;i<600;i++){const q=E.make(s,kind,'t'+i);valid(q);if(again[kind]){const w=again[kind](q);if(!Number.isNaN(w))assert.equal(num(q.o[q.a]),w,kind+' '+q.q);checked++;}}
// Timed parts cover every section once and add up to the exam's time; algebra and trigonometry only in CGL and CHSL.
for(const x of E.EXAMS){if(x.blocks){assert.equal(x.blocks.reduce((s,b)=>s+b.min,0),x.min);assert.deepEqual(x.blocks.flatMap(b=>b.secs),x.sections.map((_,i)=>i));}
 const hard=E.build(x.id,1,ca).questions.some(q=>/^g:math:(algebra|trig|geometry|stats):/.test(q.id));assert.equal(hard,!!x.hard,x.id);}
const mts=E.build('ssc-mts',1,ca),m1=M.score(mts.questions,mts.questions.map((q,i)=>i===0||i===40?q.a:i===1||i===41||i===42?(q.a+1)%4:-1),mts.exam.neg,3);
assert.deepEqual([m1.marks,m1.max,m1.bySection[0].lost,m1.bySection[2].lost],[4,270,0,2]);  // 2 right +6, session 1 wrong 0, session 2 two wrong -2
// Marks: UP Police 2 a question, nothing off; RRB 1/3 off; by section.
const up=E.build('up-police-constable',1,ca),right=up.questions.map((q,i)=>i<10?q.a:i<13?(q.a+1)%4:-1),r=M.score(up.questions,right,up.exam.neg,up.exam.mark);
assert.deepEqual([r.marks,r.max,r.correct,r.wrong,r.bySection[0].correct],[20,300,10,3,10]);
const rr=E.build('rrb-ntpc',1,ca),r2=M.score(rr.questions,rr.questions.map((q,i)=>i<10?q.a:i<13?(q.a+1)%4:-1),rr.exam.neg,1);assert.deepEqual([r2.marks,r2.max],[9,100]);
// A new paper each time: right shape, no repeat inside it, and no bank question again until all have been shown.
for(const x of E.EXAMS){let seen=[],n=0;const used=new Set(),pool=Object.fromEntries(Object.entries(E.bank()).map(([k,l])=>[k,l.length]));for(;;n++){const p=E.build(x.id,'new-'+n,ca,seen);assert.equal(p.questions.length,E.total(x));assert.equal(new Set(p.questions.map(q=>q.id)).size,p.questions.length,x.id);p.questions.forEach(valid);
  const own=p.questions.filter(q=>!q.id.startsWith('g:'));if(own.some(q=>used.has(q.id))||n>20)break;own.forEach(q=>used.add(q.id));seen=seen.concat(own.map(q=>q.id));}assert(n>=1,x.id);fresh[x.id]=n;}
{const p=E.build('ssc-gd','new-a',ca,[]),q=E.build('ssc-gd','new-b',ca,p.questions.map(x=>x.id)),had=new Set(p.questions.map(x=>x.id));assert(!q.questions.some(x=>had.has(x.id)));assert.equal(E.build('ssc-gd','new-<b>',ca),null);}
// Mock Test 1…10: the same all week, new on Monday; news and quiz questions of this week wait for the next one.
{const at=E.week(new Date(2027,0,6,12)),day=(d,id)=>({...ca[0],id,q:id,date:d});assert.equal(E.monday(at),'2027-01-04');assert.equal(E.week(new Date(2027,0,4,0,1)),at);assert.equal(E.week(new Date(2027,0,3,23,59)),at-1);assert.equal(E.weekly('ssc-gd',11,at,ca),null);assert.equal(E.weekly('ssc-gd',0,at,ca),null);assert.equal(E.weekly('nope',1,at,ca),null);
 const news=[...ca.map((q,i)=>({...q,date:'2026-12-2'+i})),day('2027-01-03','sunday')],ids=p=>p.questions.map(q=>q.id);
 for(const x of E.EXAMS){const week=[];for(let no=1;no<=E.TESTS;no++){const p=E.weekly(x.id,no,at,news);made++;assert.equal(p.no,no);assert.equal(p.questions.length,E.total(x));assert.equal(new Set(ids(p)).size,E.total(x));p.questions.forEach(valid);week.push(ids(p));}
  assert.deepEqual(ids(E.weekly(x.id,2,at,[day('2027-01-05','tuesday'),...news])),week[1],x.id);
  const one=new Set(week[0]);assert(!week[1].some(q=>one.has(q)),x.id+' 1 and 2 share');
  const next=ids(E.weekly(x.id,1,at+1,news));assert(next.filter(q=>one.has(q)).length<E.total(x)/2,x.id+' next week');}}
// Class and computer tests: only that class's questions, no question in two of its tests, every question found again; a chapter's test asks that chapter only.
{let n=0;const at=E.week(Date.now()),own=x=>Object.keys(x.sections[0].mix)[0];for(const x of [...E.SCHOOL,...E.SCHOOL.flatMap(x=>Array.from({length:20},(_,i)=>E.exam(x.id+'.'+i))).filter(Boolean)]){const seen=new Set(),pool=E.school()[own(x)];assert(pool.length>=40,x.id);if(!x.ch)assert(E.tests(x)>=2,x.id);
 for(let no=1;no<=E.tests(x);no++){n++;const p=E.weekly(x.id,no,at,ca);assert.equal(p.questions.length,E.total(x),x.id);for(const q of p.questions){/* typed by hand, so 0.00450 and 6.022 are meant */assert(q.o.length===4&&new Set(q.o).size===4&&q.o.every(Boolean)&&q.a>=0&&q.a<4&&!/undefined|\bNaN\b/.test(JSON.stringify(q)),q.q);assert(q.t&&q.e,q.q);assert.equal(q.s,own(x));if(x.ch)assert.equal(q.ch,x.ch);assert(!seen.has(q.id),x.id+' repeats '+q.q);seen.add(q.id);assert.equal(E.find(q.id).q,q.q);}}
 assert.equal(E.weekly(x.id,E.tests(x)+1,at,ca),null);assert.equal(E.build(x.id,'new-1',ca,[]).questions.length,E.total(x));}
 for(const id of ['ten-science.1','ten-science.6','computer.1','computer.5'])assert(E.exam(id),id);for(const id of ['ten-science.0','ten-science.14','nine-science.1','ssc-gd.5','nope.0'])assert.equal(E.exam(id),null,id);console.log(`PASS ${n} class and chapter tests, ${Object.values(E.school()).flat().length} questions`);}
// One subject of a paper: right size and marking, no question in two of its tests, and every question found again.
{let n=0;const at=E.week(Date.now());for(const x of E.EXAMS){assert.equal(E.total(E.exam(x.id+'.0')),E.total(x));let min=0;x.sections.forEach((s,i)=>{const id=`${x.id}.${i+1}`,y=E.exam(id),size=Object.values(s.mix).reduce((a,b)=>a+b,0),had=new Set();if(size>=10)assert.equal(E.total(y),size,id);assert(E.total(y)>=10&&y.min>=5&&y.mark===x.mark,id);if(size>=10)min+=y.min;assert(E.tests(y)>=3,id+' '+E.tests(y));
  for(let no=1;no<=E.tests(y);no++){n++;const p=E.weekly(id,no,at,[]);assert.equal(p.questions.length,E.total(y),id);assert.equal(new Set(text(p)).size,p.questions.length,id);p.questions.forEach(valid);for(const q of p.questions){assert(E.find(q.id),q.id);assert.equal(E.find(q.id).q,q.q);if(q.s!=='gk'){assert(!had.has(q.id),id);had.add(q.id);}}}});assert(min<=x.min+x.sections.length,x.id);}
 assert.deepEqual([1,3].map(k=>E.exam('ssc-mts.'+k).neg),[0,1]);assert.equal(E.exam('ssc-cgl.2').min,15);console.log(`PASS ${n} subject tests`);}
// Revise mistakes finds paper questions again, made ones too.
const ids=[up.questions[0].id,up.questions[149].id],back=M.pick({days:[]},{mode:'wrong',wrong:ids,extra:ids.map(E.find)});assert.equal(back.questions.length,2);
console.log(`PASS ${E.EXAMS.length} exam patterns, ${made} papers without repeats, ${checked} answers worked out twice, marks by exam rule`);
console.log('New papers before a bank question comes again:',JSON.stringify(fresh));
