/* Mock test logic: bank checks, test picking, scoring with negative marking, device-only history. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const M=require('../site/assets/mocktest.js');
const raw=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','quiz-bank.json'),'utf8'));
const bank=M.clean(raw);
assert.equal(bank.days.length,2);assert.equal(bank.days[0].date,'2026-12-19');assert.equal(M.all(bank).length,52);
// Bad items are dropped, never shown.
const bad=JSON.parse(JSON.stringify(raw));const q0=bad.days[0].questions;
q0[0].o=['a','b','c'];q0[1].a=4;q0[2].s='astrology';q0[3].src={name:'x',url:'javascript:alert(1)'};q0[4].q='';
const b2=M.clean(bad);assert.equal(b2.days[0].questions.length,22);assert.ok(!b2.days[0].questions.find(x=>x.id===q0[3].id).src);
assert.deepEqual(M.clean(null).days,[]);assert.deepEqual(M.clean({days:'x'}).days,[]);
// Today: the newest day, all subjects in order.
const today=M.pick(bank,{mode:'today',count:100});assert.equal(today.questions.length,26);assert.equal(today.title,'2026-12-19');
assert.deepEqual([...new Set(today.questions.map(q=>q.s))],['ca','gk','computer','science','math','reasoning']);
// Subject: only that subject, shuffled, same seed same test.
const m1=M.pick(bank,{mode:'subject',subject:'math',count:8,seed:'a'}),m2=M.pick(bank,{mode:'subject',subject:'math',count:8,seed:'a'});
assert.equal(m1.questions.length,8);assert.ok(m1.questions.every(q=>q.s==='math'));assert.deepEqual(m1.questions.map(q=>q.id),m2.questions.map(q=>q.id));
// Topic: its lesson comes with it (first the knowledge, then the questions).
const t=M.topics(bank).find(x=>x.subject==='math');assert.ok(t.lesson.length>=3);
const gk=M.topics(bank).find(x=>x.subject==='gk');assert.equal(gk.easy.length,gk.lesson.length);assert.equal(gk.easy[0],'आसान भाषा 0');
const odd=M.clean({version:1,days:[{date:'2026-12-20',topics:{gk:{name:'X',lesson:['a',5,'b'],easy:['ea','eb','ec']}},questions:[{id:'q1',s:'gk',q:'Q?',o:['1','2','3','4'],a:0,e:'',t:'X'}]}]});assert.deepEqual([odd.days[0]?.topics.gk.lesson,odd.days[0]?.topics.gk.easy],[['a','b'],['ea','ec']]);
const tp=M.pick(bank,{mode:'topic',topic:'math|'+t.name,count:20});assert.ok(tp.questions.length>=1&&tp.questions.every(q=>q.t===t.name));assert.deepEqual(tp.lesson,t.lesson);
// Score: 2 right, 1 wrong, 1 skipped; negative marking 1/4.
const qs=today.questions.slice(0,4),ans=[qs[0].a,qs[1].a,(qs[2].a+1)%4,-1];
const r=M.score(qs,ans,0.25);assert.deepEqual([r.correct,r.wrong,r.skipped,r.marks,r.accuracy],[2,1,1,1.75,66.7]);
assert.equal(M.score(qs,ans,0).marks,2);assert.equal(M.score(qs,ans,0.33).negative,1/3);
// History stays on the device; a wrong question leaves the revise list once answered right.
const store={d:{},getItem(k){return this.d[k]??null},setItem(k,v){this.d[k]=String(v)},removeItem(k){delete this.d[k]}};
let h=M.record(store,r,'test',"2026-12-19 10:00");assert.equal(h.tests.length,1);assert.deepEqual(new Set(h.wrong),new Set([qs[2].id,qs[3].id]));
const again=M.pick(bank,{mode:'wrong',wrong:h.wrong,count:20});assert.equal(again.questions.length,2);
h=M.record(store,M.score([qs[2]],[qs[2].a],0),'again');assert.deepEqual(h.wrong,[qs[3].id]);
store.d[M.HISTORY_KEY]='{broken';assert.deepEqual(M.load(store),{tests:[],wrong:[],seen:[]});M.forget(store);assert.equal(store.getItem(M.HISTORY_KEY),null);
// Weak topics: under 60% right.
assert.ok(M.weak(M.score(qs,[-1,-1,-1,-1],0)).length>=1);
console.log('PASS mock test bank checks, today/subject/topic/revise tests, negative marking and device-only history');

{// Week, month and year of current affairs; unseen questions first; a year is kept when the source drops old days.
const M=require('../site/assets/mocktest.js'),A=require('node:assert/strict'),day=i=>new Date(Date.UTC(2026,11,24)-i*864e5).toISOString().slice(0,10),q=(d,s,n)=>({id:d+s+n,s,q:d+s+n,o:['a','b','c','d'],a:0});
const mk=(from,to)=>({version:1,days:Array.from({length:to-from},(_,i)=>({date:day(from+i),topics:{},questions:[q(day(from+i),'ca',1),q(day(from+i),'gk',1)]}))}),b=M.clean(M.merge(mk(50,400),mk(0,60)));
A.deepEqual(['week','month','year'].map(r=>M.affairs(b,r).length),[7,30,365]);A.equal(b.days[0].questions.length,2);A.equal(b.days[100].questions.length,1);
const mem={},st={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v;}};let had=new Set();
for(let i=0;i<3;i++){const p=M.pick(b,{mode:'month',count:10,seed:i,seen:M.load(st).seen});A.equal(p.questions.length,10);for(const x of p.questions){A(!had.has(x.id));had.add(x.id);}M.see(st,p.questions);}
A.equal(M.load(st).seen.length,30);M.see(st,[{id:'g:math:si:1'}]);A.equal(M.load(st).seen.length,30);console.log('PASS week, month, year; no repeat before all are seen');}
