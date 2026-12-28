/* The lessons: complete, no repeated or missing options, and every line readable by a Hindi voice. */
const assert=require('node:assert/strict');
const COURSES=require('../site/assets/courses.js');
const {LESSONS,spoken,shown}=require('../site/assets/lessons.js');
assert.equal(new Set(LESSONS.map(l=>l.id)).size,LESSONS.length);let lines=0,asked=0;
const listed=new Set();for(const c of COURSES){const ids=c.subjects.flatMap(s=>s.chapters.map(k=>k[0]));assert.equal(new Set(ids).size,ids.length,c.id);ids.forEach(i=>listed.add(i));for(const s of c.subjects)assert(s.name.length===2&&s.chapters.every(k=>k.length===2&&k[1]));}
for(const l of LESSONS)assert(listed.has(l.id),l.id+' is in no course');
for(const l of LESSONS){
 assert.match(l.id,/^[a-z-]+$/);for(const k of ['name','en','subject','icon','trick'])assert(l[k],l.id+' '+k);
 assert.equal(l.parts.length,6,l.id);assert(l.points.length>=5);assert.equal(l.quiz.length,5);
 for(const p of l.parts){
  assert(p.title&&!/["<>&]/.test(p.title));const art=p.art();assert(!/undefined|NaN|style=|<script/.test(art),p.title);
  // Every opened tag is closed.
  let depth=0;for(const [,close,self] of art.matchAll(/<(\/?)[a-z]+[^>]*?(\/?)>/g)){if(close)depth--;else if(!self)depth++;assert(depth>=0);}assert.equal(depth,0,p.title);
  assert.equal(p.lines.length,4,p.title);
  for(const t of p.lines){lines++;const s=spoken(t);assert(!/[\[\]|]/.test(shown(t)+s),t);assert(!/[=×÷→\/%–−+₹]|\b\d{4}\b/.test(s),'not speakable: '+s);assert(s.length<=130,'too long for one breath: '+s);assert(/[।?!]$/.test(t),t);}
 }
 for(const q of l.quiz){asked++;assert.equal(q.length,6,q[0]);assert(q.every(Boolean));assert.equal(new Set(q.slice(1,5)).size,4,q[0]);}
}
console.log(`PASS ${LESSONS.length} lessons, ${lines} spoken lines, ${asked} questions`);
