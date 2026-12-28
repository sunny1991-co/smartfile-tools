/* Exam papers: patterns, no repeated questions, valid options, and maths/reasoning answers worked out again here. */
const assert=require('node:assert/strict');
globalThis.ExamAddaPaperBank=require('../scripts/quiz-bank.cjs').paperBank();
const E=require('../site/assets/papers.js'),M=require('../site/assets/mocktest.js');
const shape=Object.fromEntries(E.EXAMS.map(x=>[x.id,[E.total(x),x.min,x.mark,+x.neg.toFixed(2)]]));
assert.deepEqual(shape,{'rrb-ntpc':[100,90,1,.33],'rrb-group-d':[100,90,1,.33],'rrb-alp':[75,60,1,.33],'rpf-constable':[120,90,1,.33],'up-police-constable':[150,120,2,0],'up-police-si':[160,120,2.5,0],'delhi-police-constable':[100,90,1,.25],'bihar-police-constable':[100,120,1,0],'ssc-gd':[80,60,2,.25]});
const ca=Array.from({length:8},(_,i)=>({id:'ca'+i,s:'ca',q:'CA '+i,o:['1','2','3','4'],a:0,e:'',t:''}));
const valid=q=>{assert.equal(q.o.length,4);assert.equal(new Set(q.o).size,4,JSON.stringify(q));assert.ok(q.a>=0&&q.a<4);assert.ok(!/undefined|NaN|Infinity|\d\.\d{3}/.test(JSON.stringify([q.q,q.o,q.e])),JSON.stringify(q));};
let made=0;
for(const x of E.EXAMS){const seen=new Set();assert.ok(E.papers(x)>=4,x.id);
 for(let no=1;no<=E.papers(x);no++){const p=E.build(x.id,no,ca);made++;assert.equal(p.questions.length,E.total(x),x.id+no);
  assert.equal(new Set(p.questions.map(q=>q.id)).size,p.questions.length,'repeat in '+x.id+no);p.questions.forEach(valid);
  assert.deepEqual(E.build(x.id,no,ca).questions.map(q=>q.id+q.a),p.questions.map(q=>q.id+q.a));
  x.sections.forEach((s,i)=>assert.equal(p.questions.filter(q=>q.sec===i).length,Object.values(s.mix).reduce((a,b)=>a+b,0)));
  for(const q of p.questions)if(q.s!=='ca'&&!(q.s==='gk')){assert.ok(!seen.has(q.id),'shared '+q.q);seen.add(q.id);}
  for(const q of p.questions)if(q.s!=='ca')assert.deepEqual([E.find(q.id).q,E.find(q.id).a],[q.q,q.a]);}
 assert.equal(E.build(x.id,99,ca),null);}
assert.equal(E.find('g:math:constructor:1'),null);assert.equal(E.find('nope'),null);
// Every kind, many times: valid options, and the answer checked by a second method.
const num=s=>Number(String(s).replace(/[^\d.-]/g,''));let checked=0;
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
 codesum:q=>{const w=/तो ([A-Z]+) = \?/.exec(q.q)[1];return [...w].reduce((s,c)=>s+c.charCodeAt(0)-64,0);},
 distance:q=>{const n=q.q.match(/\d+/g).map(Number);return Math.hypot(n[0],n[1]);}
};
for(const [s,kinds] of Object.entries(E.KINDS))for(const kind of Object.keys(kinds))for(let i=0;i<600;i++){const q=E.make(s,kind,'t'+i);valid(q);if(again[kind]){assert.equal(num(q.o[q.a]),again[kind](q),kind+' '+q.q);checked++;}}
// Marks: UP Police 2 a question, nothing off; RRB 1/3 off; by section.
const up=E.build('up-police-constable',1,ca),right=up.questions.map((q,i)=>i<10?q.a:i<13?(q.a+1)%4:-1),r=M.score(up.questions,right,up.exam.neg,up.exam.mark);
assert.deepEqual([r.marks,r.max,r.correct,r.wrong,r.bySection[0].correct],[20,300,10,3,10]);
const rr=E.build('rrb-ntpc',1,ca),r2=M.score(rr.questions,rr.questions.map((q,i)=>i<10?q.a:i<13?(q.a+1)%4:-1),rr.exam.neg,1);assert.deepEqual([r2.marks,r2.max],[9,100]);
// Revise mistakes finds paper questions again, made ones too.
const ids=[up.questions[0].id,up.questions[149].id],back=M.pick({days:[]},{mode:'wrong',wrong:ids,extra:ids.map(E.find)});assert.equal(back.questions.length,2);
console.log(`PASS ${E.EXAMS.length} exam patterns, ${made} papers without repeats, ${checked} answers worked out twice, marks by exam rule`);
