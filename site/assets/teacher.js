/* "Ask the teacher" of the learn page: finds the part of our own chapters that fits a question, typed in Hindi or in
   Roman letters, and works out simple sums. Nothing is sent anywhere. It is a search, not an AI. */
(function(root){
"use strict";
const MAP={"क":"k","ख":"k","ग":"g","घ":"g","ङ":"n","च":"c","छ":"c","ज":"j","झ":"j","ञ":"n","ट":"t","ठ":"t","ड":"d","ढ":"d","ण":"n","त":"t","थ":"t","द":"d","ध":"d","न":"n","प":"p","फ":"f","ब":"b","भ":"b","म":"m","य":"","र":"r","ल":"l","व":"v","श":"s","ष":"s","स":"s","ह":"h","ं":"n","ँ":"n","ृ":"r","ऋ":"r"};
/* The consonants of a word, the same for संधि and "sandhi". */
const SHORT={ai:"ai","एआई":"ai",ip:"ip","आईपी":"ip",upi:"upi","यूपीआई":"upi"}; // short names that have no consonants to go by
function key(w){if(Object.hasOwn(SHORT,w))return SHORT[w];let k="";if(/[ऀ-ॿ]/.test(w))for(const c of w.normalize("NFD").replace(/(.)्\1/g,"$1"))k+=MAP[c]||"";
 else k=w.toLowerCase().replace(/(.)\1/g,"$1").replace(/ph/g,"f").replace(/([kgcjtdbs])h/g,"$1").replace(/sh/g,"s").replace(/w/g,"v").replace(/z/g,"j").replace(/q/g,"k").replace(/x/g,"ks").replace(/[aeiou]/g,"").replace(/y/g,"");
 return k.replace(/m(?=[pb])/g,"n");}
const STOP=new Set("क्या है हैं हो होता होती होते कैसे कौन कौनसा कौनसी किसे किसने किस कब कहां क्यों का की के को से में पर और या यह वह ये वे मुझे मुझको बताओ बताइए बताना समझाओ समझाइए समझाना निकालें निकाले निकालते करें करते किया कहते मतलब अर्थ सर मैडम जी एक था थी थे सी सा बनवाया बनवाई बनवाए बनाया बनाई बनाए बनाते बनाना लगा दिया हुआ हुई गया जाता कितना कितने कितनी कहा लिखा kya hai hain ho hota hoti hote kaise kaun kon kaunsa kaunsi konsa konsi kise kisne kis kab kahan kaha kyon kyu kyun ka ki ke ko se me mein main par aur ya yah yeh vah woh mujhe batao bataiye samjhao samjhaiye nikale nikalte nikalen kare karte kiya kahte kehte matlab arth sir ji ek tha thi the si sa banvaya banwaya banvai banwai banaya banayi banai banate banana diya hua hui gaya jata kitna kitne kitni kaha what is are the of a an how who when where why in to".split(" "));
const list=t=>(t.match(/[ऀ-ॿ]+|[a-z]+|\d+/gi)||[]).map(w=>w.toLowerCase()).filter(w=>!STOP.has(w)).map(w=>({w,k:/\d/.test(w)?w:key(w)})).filter(x=>x.k.length>1||/\d/.test(x.k));
const same=(a,b)=>!/[ऀ-ॿ]/.test(a)||a.slice(0,2)===b.slice(0,2); // a Hindi word must also begin alike: बिरयानी is not भरना
/* 200 का 15%  |  12 × 5 */
function sum(q){const t=q.replace(/[०-९]/g,d=>"०१२३४५६७८९".indexOf(d)).replace(/,/g,""),fix=n=>String(Math.round(n*1e4)/1e4);let m=t.match(/(\d+(?:\.\d+)?)\s*(?:का|ka|of)\s*(\d+(?:\.\d+)?)\s*(?:%|प्रतिशत|percent|pratishat)/i);
 if(m){const [n,p]=[Number(m[1]),Number(m[2])],one=fix(n/100);return [`${fix(n)} को 100 से भाग दो, 1% = ${one}।`,`${one} को ${fix(p)} से गुणा करो।`,`जवाब ${fix(n*p/100)} है।`];}
 m=t.match(/^\D*?(\d+(?:\.\d+)?)\s*([+\-−x*×÷\/])\s*(\d+(?:\.\d+)?)\D*$/i);if(!m)return null;const a=Number(m[1]),b=Number(m[3]),o=/[x*×]/i.test(m[2])?"×":/[÷\/]/.test(m[2])?"÷":m[2]==="+"?"+":"−";if(o==="÷"&&!b)return ["किसी संख्या को 0 से भाग नहीं दे सकते।"];
 return [`${fix(a)} ${o} ${fix(b)} = ${fix(o==="×"?a*b:o==="÷"?a/b:o==="+"?a+b:a-b)}।`];}
/* Other names people search by. */
const ALSO={"computer-network":"ip address dns","digital-services":"upi pin","ai-what":"ai एआई","computer-intro":"computer","important-days":"teacher day children day yoga day womens day diwas jayanti","plant-food":"photosynthesis prakash sanshleshan","diseases":"bimari disease","interest":"byaj sud","area":"kshetrafal perimeter","profit-loss":"labh hani munafa nuksan","time-distance":"speed chal train","computer-memory":"ram rom memory","law-intro":"bns bnss bsa ipc crpc","law-fir":"fir zero","law-arrest":"arrest bail jamanat","law-evidence":"evidence saboot gavah","law-body":"murder kidnapping hatya","law-property":"theft robbery dacoity cheating","law-women":"stalking posh","law-family":"dowry dahej","law-children":"pocso posco juvenile","law-citizen":"rti cyber helmet","hr-intro":"hansi","en-speech":"noun pronoun verb adjective adverb conjunction","en-tense":"tense","en-agreement":"subject verb","en-articles":"article articles","en-prepositions":"preposition prepositions","en-voice":"active passive voice","en-narration":"narration direct indirect speech","en-errors":"error errors spotting","en-vocabulary":"vocabulary synonym antonym phobia one word substitution","en-reading":"cloze comprehension jumble"};
let index=null,made=0;
/* One entry a part: the words of its title, text, chapter name and chapter questions, by key; and its text as a run of keys. */
function build(lessons){index=[];made=lessons.length;for(const l of lessons)l.parts.forEach((part,i)=>{const e={l,part,i,at:new Map(),run:""},put=(text,field)=>{const found=list(text);for(const x of found){const m=e.at.get(x.k)||{words:new Set()};m.words.add(x.w);m[field]=true;e.at.set(x.k,m);}return found;};
 put([l.name,l.en,l.id.replace(/-/g," ")].join(" "),"name");put(ALSO[l.id]||"","title");put(part.title,"title");/* the example sentences of the English lectures are not what they are about */const own=t=>/^en-/.test(l.id)?t.replace(/[a-z]+/gi," "):t;e.run=" "+put([part.title,own([...part.lines,part.board||""].join(" "))].join(" "),"body").map(x=>x.k).join(" ")+" ";for(const q of l.quiz)put(own(q[0]+" "+q[1]),"quiz");index.push(e);});}
/* {sum} or {part, lessons}; null when too little of the question is found. */
function answer(q,lessons){const s=sum(q);if(s)return {sum:s};if(!index||made!==lessons.length)build(lessons);const ks=list(q);
 for(let i=0;i<ks.length-1;i++){const k=ks[i].k+ks[i+1].k;if(index.some(e=>e.at.has(k)))ks.splice(i,2,{w:ks[i].w,k});} // "taj mahal" = ताजमहल
 if(!ks.length)return null;
 const get=(e,x)=>{const m=e.at.get(x.k);return m&&[...m.words].some(w=>same(x.w,w))?m:null;},rare=ks.map(x=>Math.log((index.length+1)/(index.filter(e=>get(e,x)).length+.5))),total=rare.reduce((a,b)=>a+b,0);
 const found=index.map(e=>{let hit=0,score=e.i?0:.3;ks.forEach((x,i)=>{const m=get(e,x);if(!m)return;hit+=rare[i]*(m.body||m.name||m.title?1:.5);score+=rare[i]*((m.title?2:0)+(m.body?1.5:0)+(m.name?1.2:0)+(m.quiz?.6:0)+(m.words.has(x.w)?1.5:0));if(i&&e.run.includes(` ${ks[i-1].k} ${x.k} `))score+=2*rare[i];});return {e,hit,score};}).filter(x=>x.hit>=total*.6).sort((a,b)=>b.score-a.score);
 if(!found.length)return null;return {part:found[0].e.part,lessons:[...new Set(found.filter(x=>x.score>=found[0].score*.75).map(x=>x.e.l))].slice(0,2)};}
root.SmartTeacher={answer,key};
if(typeof module!=="undefined"&&module.exports)module.exports=root.SmartTeacher;
})(typeof globalThis!=="undefined"?globalThis:this);
