/* Mock interview: the questions, how answers are judged, and that a wrong option never counts as right. */
const assert=require('node:assert/strict');
const I=require('../site/assets/interview.js');require('../site/assets/quiz-bank.js');require('../site/assets/paper-bank.js');require('../site/assets/school-bank.js');globalThis.SmartMock=require('../site/assets/mocktest.js');
for(const q of I.TALK){const r=I.talk(q,q.model);assert.ok(r.mark===10&&!r.miss.length&&!r.notes.length,q.id+' '+JSON.stringify(r));assert.match(q.q,/[।?]$/);for(const t of [q.q,q.model,q.tip])assert.ok(!/undefined|\s{2}/.test(t),q.id);}
const intro=I.TALK[0],weak=I.TALK.find(q=>q.id==='weakness'),teach=I.TALK.find(q=>q.id==='weak-child');
let r=I.talk(intro,'मेरा नाम सुनील है');assert.ok(r.mark<=3&&r.miss.length===4&&r.ask);
for(const t of ['','मुझे नहीं पता','पता नहीं'])assert.equal(I.talk(intro,t).mark,0,t);
r=I.talk(weak,'सर मुझमें कोई कमी नहीं है मैं सब काम अच्छे से कर लेता हूं');assert.ok(r.mark<=4&&r.notes.some(n=>n.includes('नुकसान')),JSON.stringify(r));
assert.ok(I.talk(teach,'मैं उसे डांट कर पढ़ाऊंगा और नहीं पढ़ेगा तो सज़ा दूंगा जिससे वह पढ़ने लगे').notes.some(n=>n.includes('मारने')));
const bank=I.facts();assert.ok(bank.length>400,bank.length);for(const s of ['gk','ca','science','computer'])assert.ok(bank.some(f=>f.s===s),s);
for(const f of bank){assert.ok(I.fact(f,'जी इसका जवाब '+f.right+' है').ok,f.q+' '+f.right);for(const w of f.wrong)assert.ok(!I.fact(f,w).ok,`${f.q}: ${w}`);assert.ok(!I.fact(f,'').ok&&!I.fact(f,'मुझे नहीं पता').ok);}
const fact={right:'43',wrong:['23','53','33'],why:''};assert.ok(I.fact(fact,'४३').ok&&!I.fact(fact,'430').ok&&!I.fact(fact,'43 या 23').ok);
assert.ok(I.fact({right:'हैदराबाद',wrong:['मैसूर','पुणे','चेन्नई']},'hyderabad').ok);
for(const type of Object.keys(I.TYPES))for(const n of [6,10,16])for(let k=0;k<20;k++){const p=I.plan(type,n,bank);assert.equal(p.length,n,type+n);assert.equal(new Set(p.map(q=>q.q)).size,n);assert.equal(p[0].id,'intro');assert.equal(p.at(-1).id,'ask-us');assert.equal(p.filter(q=>q.right).length,Math.round(n*.3));assert.ok(p.some(q=>q.who&&q.who.length<5&&q.who.includes(type)));}
console.log(`PASS mock interview: ${I.TALK.length} talking questions, ${bank.length} knowledge questions; no wrong option accepted`);
