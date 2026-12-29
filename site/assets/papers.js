/* Full exam papers for the mock test: each exam's real pattern (questions, time, marks, negative marking) and papers
   built to it. GK, Hindi, science and computer come from the checked bank (data/paper-bank.txt → paper-bank.js);
   maths and reasoning are made here from numbers, so the answer is calculated, never typed in.
   The same exam and paper number always give the same questions (current affairs: the newest approved ones). */
(function(root){
"use strict";
const T=1/3;
/* blocks: parts with their own clock (min) and, where it differs, their own negative marking; one closes before the next opens.
   hard: maths with algebra, geometry and trigonometry too. mix: questions of each subject in a section. Patterns checked Dec 2026; "note" says what is not in the official notice.
   A pattern change: edit the row here and the table on the page follows. */
const LAST=["Pattern of the last exam as published on exam sites; check the new official notice.","पैटर्न पिछली परीक्षा का है, जैसा परीक्षा वेबसाइटों पर मिला; नया सरकारी नोटिस देख लें।"];
const EXAMS=[
{id:"rrb-ntpc",group:"central",name:["RRB NTPC (CBT 1)","RRB NTPC (CBT 1)"],min:90,mark:1,neg:T,sections:[
 {name:["General awareness","सामान्य जागरूकता"],mix:{gk:20,science:12,ca:5,computer:3}},{name:["Mathematics","गणित"],mix:{math:30}},{name:["Reasoning","रीज़निंग"],mix:{reasoning:30}}]},
{id:"rrb-group-d",group:"central",name:["RRB Group D (CBT)","RRB ग्रुप D (CBT)"],min:90,mark:1,neg:T,sections:[
 {name:["General science","सामान्य विज्ञान"],mix:{science:25}},{name:["Mathematics","गणित"],mix:{math:25}},{name:["Reasoning","रीज़निंग"],mix:{reasoning:30}},{name:["GK and current affairs","GK और करंट अफेयर्स"],mix:{gk:14,ca:6}}]},
{id:"rrb-alp",group:"central",name:["RRB ALP (CBT 1)","RRB ALP, लोको पायलट (CBT 1)"],min:60,mark:1,neg:T,sections:[
 {name:["Mathematics","गणित"],mix:{math:25}},{name:["Reasoning","रीज़निंग"],mix:{reasoning:25}},{name:["General science","सामान्य विज्ञान"],mix:{science:25}}]},
{id:"rpf-constable",group:"central",name:["RPF Constable","RPF कॉन्स्टेबल"],min:90,mark:1,neg:T,sections:[
 {name:["General awareness","सामान्य जागरूकता"],mix:{gk:34,science:8,ca:5,computer:3}},{name:["Arithmetic","अंकगणित"],mix:{math:35}},{name:["Reasoning","रीज़निंग"],mix:{reasoning:35}}]},
{id:"up-police-constable",group:"up",name:["UP Police Constable","UP पुलिस कॉन्स्टेबल"],min:120,mark:2,neg:0,sections:[
 {name:["General knowledge","सामान्य ज्ञान"],mix:{gk:20,up:8,science:4,ca:4,computer:2}},{name:["General Hindi","सामान्य हिंदी"],mix:{hindi:37}},{name:["Numerical ability","संख्यात्मक योग्यता"],mix:{math:38}},{name:["Mental aptitude and reasoning","मानसिक अभिरुचि और रीज़निंग"],mix:{reasoning:37}}],
 note:["Negative marking (0.5) was removed from the 2026 exam. The split between subjects is approximate.","2026 की परीक्षा से नेगेटिव मार्किंग (0.5) हटा दी गई है। विषयों में सवालों का बंटवारा लगभग है।"]},
{id:"up-police-si",group:"up",name:["UP Police SI (Sub Inspector)","UP पुलिस SI (दारोगा)"],min:120,mark:2.5,neg:0,sections:[
 {name:["General Hindi","सामान्य हिंदी"],mix:{hindi:40}},{name:["Law, constitution and GK","मूलविधि, संविधान और सामान्य ज्ञान"],mix:{gk:22,law:6,up:6,science:3,ca:3}},{name:["Numerical and mental ability","संख्यात्मक और मानसिक योग्यता"],mix:{math:40}},{name:["Mental aptitude and reasoning","मानसिक अभिरुचि और रीज़निंग"],mix:{reasoning:40}}],
 note:["The real paper asks more basic law (moolvidhi) than this one; practise it separately too.","असली पेपर में मूलविधि (कानून) के सवाल इससे ज़्यादा आते हैं, उनकी तैयारी अलग से भी करें।"]},
{id:"delhi-police-constable",group:"central",name:["Delhi Police Constable","दिल्ली पुलिस कॉन्स्टेबल"],min:90,mark:1,neg:0.25,sections:[
 {name:["GK and current affairs","GK और करंट अफेयर्स"],mix:{gk:35,science:8,ca:7}},{name:["Reasoning","रीज़निंग"],mix:{reasoning:25}},{name:["Numerical ability","संख्यात्मक योग्यता"],mix:{math:15}},{name:["Computer","कंप्यूटर"],mix:{computer:10}}]},
{id:"bihar-police-constable",group:"bihar",name:["Bihar Police Constable","बिहार पुलिस कॉन्स्टेबल"],min:120,mark:1,neg:0,sections:[
 {name:["General Hindi","सामान्य हिंदी"],mix:{hindi:20}},{name:["GK and current affairs","GK और करंट अफेयर्स"],mix:{gk:22,bihar:8,ca:5}},{name:["General science","सामान्य विज्ञान"],mix:{science:20}},{name:["Mathematics","गणित"],mix:{math:25}}],
 note:["Some posts (such as Special Branch) have −0.25; check your notification. The split between subjects is approximate, and the real paper also has English.","कुछ पदों (जैसे स्पेशल ब्रांच) में −0.25 है; अपनी अधिसूचना देखें। विषयों का बंटवारा लगभग है, और असली पेपर में अंग्रेज़ी भी आती है।"]},
{id:"ssc-gd",group:"central",name:["SSC GD Constable","SSC GD कॉन्स्टेबल"],min:60,mark:2,neg:0.25,sections:[
 {name:["Reasoning","रीज़निंग"],mix:{reasoning:20}},{name:["GK and awareness","सामान्य ज्ञान"],mix:{gk:12,science:5,ca:3}},{name:["Elementary mathematics","प्रारंभिक गणित"],mix:{math:20}},{name:["Hindi","हिंदी"],mix:{hindi:20}}]},
...[["ssc-cgl",["SSC CGL (Tier 1)","SSC CGL (टियर 1)"]],["ssc-chsl",["SSC CHSL (Tier 1)","SSC CHSL (टियर 1)"]]].map(([id,name])=>({id,group:"central",name,min:60,mark:2,neg:0.5,hard:true,blocks:[0,1,2,3].map(k=>({min:15,secs:[k]})),sections:[
 {name:["Reasoning","रीज़निंग"],mix:{reasoning:25}},{name:["General awareness","सामान्य जागरूकता"],mix:{gk:16,science:5,ca:3,computer:1}},{name:["Quantitative aptitude","गणित"],mix:{math:25}},{name:["English","अंग्रेज़ी"],mix:{english:25}}],
 note:["From 2026 each subject has its own 15 minutes; unused time does not carry over. The real paper has more figure and passage questions.","2026 से हर विषय के अलग 15 मिनट हैं; बचा समय अगले विषय में नहीं जुड़ता। असली पेपर में चित्र और गद्यांश वाले सवाल भी आते हैं।"]})),
{id:"ssc-mts",group:"central",name:["SSC MTS and Havaldar","SSC MTS और हवलदार"],min:90,mark:3,neg:1,negText:["Session 1: no. Session 2: −1 per wrong answer","सत्र 1: नहीं। सत्र 2: हर गलत जवाब पर −1"],blocks:[{min:45,secs:[0,1],neg:0},{min:45,secs:[2,3],neg:1}],sections:[
 {name:["Numerical ability","संख्यात्मक योग्यता"],mix:{math:20}},{name:["Reasoning","रीज़निंग"],mix:{reasoning:20}},{name:["General awareness","सामान्य जागरूकता"],mix:{gk:16,science:5,ca:3,computer:1}},{name:["English","अंग्रेज़ी"],mix:{english:25}}],
 note:["The first two subjects are Session 1, the last two Session 2. In the real exam Session 2 is checked only if you qualify in Session 1. Pattern of the last notification; check the new one.","पहले दो विषय सत्र 1 हैं, आख़िरी दो सत्र 2। असली परीक्षा में सत्र 1 में पास होने पर ही सत्र 2 जांचा जाता है। पैटर्न पिछली अधिसूचना का है; नई अधिसूचना देख लें।"]}
];
const EXTRA=[
...[["ib-security-assistant",["IB Security Assistant (Tier 1)","IB सिक्योरिटी असिस्टेंट (टियर 1)"],[{name:["General awareness","सामान्य जागरूकता"],mix:{gk:13,ca:7}},{name:["General studies","सामान्य अध्ययन"],mix:{gk:12,science:8}}]],["ib-mts",["IB MTS (Tier 1)","IB MTS (टियर 1)"],[{name:["General awareness","सामान्य जागरूकता"],mix:{gk:25,science:8,ca:7}}]]].map(([id,name,gk])=>({id,group:"central",name,min:60,mark:1,neg:0.25,sections:[...gk,
 {name:["Quantitative aptitude","गणित"],mix:{math:20}},{name:["Reasoning","रीज़निंग"],mix:{reasoning:20}},{name:["English","अंग्रेज़ी"],mix:{english:20}}],note:LAST})),
{id:"upsssc-pet",group:"up",name:["UPSSSC PET","UPSSSC PET"],min:120,mark:1,neg:0.25,sections:[
 {name:["History, geography, economy and constitution","इतिहास, भूगोल, अर्थव्यवस्था और संविधान"],mix:{gk:25}},{name:["General science","सामान्य विज्ञान"],mix:{science:5}},{name:["Elementary arithmetic","प्रारंभिक अंकगणित"],mix:{math:5}},{name:["General Hindi","सामान्य हिंदी"],mix:{hindi:5}},{name:["General English","सामान्य अंग्रेज़ी"],mix:{english:5}},{name:["Logic and reasoning","तर्क और रीज़निंग"],mix:{reasoning:5}},{name:["Current affairs and general awareness","करंट अफेयर्स और सामान्य जागरूकता"],mix:{ca:10,up:6,gk:4}},{name:["Unseen Hindi passages","अपठित हिंदी गद्यांश"],mix:{passage:10}},{name:["Graphs and tables","ग्राफ और तालिका"],mix:{data:20}}],
 note:["The real paper names 15 subjects; history to constitution (5 of 5 questions) are one part here, as are graphs and tables. "+LAST[0],"असली पेपर में 15 विषय अलग लिखे होते हैं; यहां इतिहास से संविधान तक (5-5 सवाल) एक हिस्से में हैं, और ग्राफ-तालिका भी एक साथ। "+LAST[1]]},
{id:"bssc-inter",group:"bihar",name:["BSSC Inter Level (Prelims)","BSSC इंटर लेवल (प्रारंभिक)"],min:135,mark:4,neg:1,sections:[
 {name:["General studies","सामान्य अध्ययन"],mix:{gk:34,bihar:10,ca:6}},{name:["General science and mathematics","सामान्य विज्ञान और गणित"],mix:{science:25,math:25}},{name:["Mental ability and reasoning","मानसिक क्षमता और रीज़निंग"],mix:{reasoning:50}}],note:LAST},
{id:"mp-police-constable",group:"mp",name:["MP Police Constable","MP पुलिस कॉन्स्टेबल"],min:120,mark:1,neg:0,sections:[
 {name:["General knowledge and reasoning","सामान्य ज्ञान और तार्किक ज्ञान"],mix:{mp:12,gk:12,ca:4,reasoning:12}},{name:["Intellectual and mental ability","बौद्धिक क्षमता और मानसिक अभिरुचि"],mix:{reasoning:30}},{name:["Science and simple arithmetic","विज्ञान और सरल अंकगणित"],mix:{science:15,math:15}}],note:LAST},
{id:"rajasthan-police-constable",group:"rajasthan",name:["Rajasthan Police Constable","राजस्थान पुलिस कॉन्स्टेबल"],min:120,mark:1,neg:0.25,sections:[
 {name:["Reasoning and computer","रीज़निंग और कंप्यूटर"],mix:{reasoning:45,computer:15}},{name:["GK, science and current affairs","सामान्य ज्ञान, विज्ञान और करंट अफेयर्स"],mix:{gk:18,science:12,ca:5}},{name:["Crimes against women and children: law","महिला और बाल अपराध के कानून"],mix:{law:10}},{name:["Rajasthan GK","राजस्थान का सामान्य ज्ञान"],mix:{rajasthan:22,gk:23}}],
 note:["In the real paper all 45 questions of the last part are about Rajasthan; here 22 are, the rest are India GK. "+LAST[0],"असली पेपर में आख़िरी हिस्से के सभी 45 सवाल राजस्थान के होते हैं; यहां 22 राजस्थान के हैं, बाकी भारत के सामान्य ज्ञान के। "+LAST[1]]},
{id:"haryana-cet",group:"haryana",name:["Haryana CET (Group C)","हरियाणा CET (ग्रुप C)"],min:105,mark:1,neg:0,sections:[
 {name:["General awareness and computer","सामान्य जागरूकता और कंप्यूटर"],mix:{gk:8,ca:3,computer:4}},{name:["Reasoning","रीज़निंग"],mix:{reasoning:15}},{name:["Quantitative ability","गणित"],mix:{math:15}},{name:["English","अंग्रेज़ी"],mix:{english:15}},{name:["Hindi","हिंदी"],mix:{hindi:15}},{name:["Haryana GK","हरियाणा का सामान्य ज्ञान"],mix:{haryana:12,gk:13}}],
 note:["In the real paper the last 25 questions are about Haryana; here 12 are. There is a separate rule for questions left blank on the OMR sheet: read it in the notice. "+LAST[0],"असली पेपर में आख़िरी 25 सवाल हरियाणा से जुड़े होते हैं; यहां 12 हैं। OMR में सवाल खाली छोड़ने का अलग नियम है, उसे नोटिस में पढ़ लें। "+LAST[1]]}
];
EXAMS.push(...EXTRA);
/* Where an exam sits on the page: central or its state → exam → full paper or one subject → Mock Test 1, 2, 3 */
const GROUPS={central:["Central government","केंद्र सरकार"],up:["Uttar Pradesh","उत्तर प्रदेश"],bihar:["Bihar","बिहार"],mp:["Madhya Pradesh","मध्य प्रदेश"],rajasthan:["Rajasthan","राजस्थान"],haryana:["Haryana","हरियाणा"],school:["Class 9 to 12","कक्षा 9 से 12"],computer:["Computer","कंप्यूटर"]};
/* Tests of a class or course: objective questions only, as many different tests as its bank allows. home: its list on the learn page.
   "ten-science.3" is the test of its third chapter. */
const OBJECTIVE=["This test has objective (MCQ) questions only. The real board paper also has questions with written answers.","इस टेस्ट में सिर्फ ऑब्जेक्टिव (MCQ) सवाल हैं। बोर्ड के असली पेपर में लिखकर जवाब देने वाले सवाल भी आते हैं।"];
const SCHOOL=[["nine-science","class-ix.1","sci-nine","Class 9 Science","Class 9 विज्ञान"],["ten-science","class-ten","sci-ten","Class 10 Science","Class 10 विज्ञान"],["eleven-physics","class-xi.1","phy-eleven","Class 11 Physics","Class 11 भौतिक विज्ञान"],["eleven-chemistry","class-xi.2","chem-eleven","Class 11 Chemistry","Class 11 रसायन विज्ञान"],["eleven-biology","class-xi.3","bio-eleven","Class 11 Biology","Class 11 जीव विज्ञान"],["twelve-physics","class-xii.1","phy-twelve","Class 12 Physics","Class 12 भौतिक विज्ञान"],["twelve-chemistry","class-xii.2","chem-twelve","Class 12 Chemistry","Class 12 रसायन विज्ञान"],["twelve-biology","class-xii.3","bio-twelve","Class 12 Biology","Class 12 जीव विज्ञान"],["computer","computer","computer-course","Computer course","कंप्यूटर कोर्स"]]
 .map(([id,home,s,en,hi])=>({id,home,group:id==="computer"?"computer":"school",name:[en,hi],min:s==="computer-course"?20:25,mark:1,neg:0,sections:[{name:[en,hi],mix:{[s]:20}}],...(id==="computer"?{}:{note:OBJECTIVE})}));
const MAX_PAPERS=5;
/* ---- helpers ---- */
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)>>>0;}return h;}
function rand(seed){let s=hash(seed);const f=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
return{int:(a,b)=>a+Math.floor(f()*(b-a+1)),pick:l=>l[Math.floor(f()*l.length)],shuffle(l){const a=l.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(f()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}};}
/* [question, answer, wrong answers, trick, unit]; wrong ones that repeat or are not positive are replaced by near numbers. */
function finish(r,[q,a,wrong,e,unit]){const u=unit||"",ans=a+u,out=[];for(const w of wrong){if(typeof w==="number"&&(w<=0||!Number.isInteger(w)))continue;const t=w+u;if(t!==ans&&!out.includes(t))out.push(t);}
for(let i=0;out.length<3&&typeof a==="number"&&i<99;i++){const d=r.int(1,Math.max(4,Math.round(a/8)))*(i%2?1:-1),t=(a+d)+u;if(a+d>0&&t!==ans&&!out.includes(t))out.push(t);}
if(out.length<3)throw Error("options: "+q);const o=r.shuffle([ans,...out.slice(0,3)]);return{q,o,a:o.indexOf(ans),e};}
/* ---- Maths ---- */
const MATH={
percent:["प्रतिशत",r=>{const p=r.pick([5,10,15,20,25,30,35,40,45,60,75]),n=r.int(4,60)*20,a=n*p/100;return r.pick([
 ()=>[`${n} का ${p}% कितना होगा?`,a,[a+n/20,a*2,n-a],`${n} × ${p} ÷ 100 = ${a}`],
 ()=>[`${a}, ${n} का कितना प्रतिशत है?`,p,[p+5,p*2,100-p],`${a} × 100 ÷ ${n} = ${p}%`,"%"],
 ()=>[`किसी संख्या का ${p}% ${a} है। वह संख्या क्या है?`,n,[n+20,n-20,n*2],`${a} × 100 ÷ ${p} = ${n}`]])();}],
percentchange:["प्रतिशत",r=>{const p=r.pick([10,20,25,40,50]),a=r.int(4,40)*20,up=r.pick([true,false]),b=up?a+a*p/100:a-a*p/100;return[`किसी वस्तु का मूल्य ₹${a} से ${up?"बढ़कर":"घटकर"} ₹${b} हो गया। मूल्य में कितने प्रतिशत की ${up?"वृद्धि":"कमी"} हुई?`,p,[p+5,p*2,p-5],`अंतर ${Math.abs(b-a)}; ${Math.abs(b-a)} × 100 ÷ ${a} = ${p}%`,"%"];}],
election:["प्रतिशत",r=>{const w=r.pick([52,54,55,56,58,60,62,65]),t=r.int(10,90)*100,m=t*(2*w-100)/100;return[`दो उम्मीदवारों के चुनाव में विजेता को ${w}% मत मिले और वह ${m} मतों से जीता। कुल वैध मत कितने थे?`,t,[t+500,t*2,t-300],`मतों का अंतर ${w} − ${100-w} = ${2*w-100}%; ${m} × 100 ÷ ${2*w-100} = ${t}`];}],
profit:["लाभ और हानि",r=>{const c=r.int(2,40)*100,p=r.pick([10,15,20,25,30,40]),g=c*p/100;return r.pick([
 ()=>[`₹${c} में खरीदी वस्तु ${p}% लाभ पर बेची गई। विक्रय मूल्य क्या है?`,c+g,[c-g,c+p,c+g+50],`लाभ ${c} × ${p}% = ${g}; ${c} + ${g} = ${c+g}`],
 ()=>[`₹${c} में खरीदी वस्तु ₹${c-g} में बेची गई। हानि प्रतिशत क्या है?`,p,[p+5,p*2,p+2],`हानि ${g}; ${g} × 100 ÷ ${c} = ${p}%`,"%"],
 ()=>[`एक वस्तु ₹${c+g} में बेचने पर ${p}% लाभ होता है। क्रय मूल्य क्या है?`,c,[c+g/2,c-g,c+100],`${c+g} × 100 ÷ ${100+p} = ${c}`]])();}],
discount:["बट्टा (छूट)",r=>{const m=r.int(3,40)*100,d=r.pick([5,10,15,20,25,30]),s=m-m*d/100;return r.pick([
 ()=>[`₹${m} अंकित मूल्य की वस्तु पर ${d}% छूट है। विक्रय मूल्य क्या है?`,s,[m*d/100,m-d,s+50],`छूट ${m*d/100}; ${m} − ${m*d/100} = ${s}`],
 ()=>[`₹${m} अंकित मूल्य की वस्तु ₹${s} में बेची गई। छूट का प्रतिशत क्या है?`,d,[d+5,d*2,d+3],`छूट ${m-s}; ${m-s} × 100 ÷ ${m} = ${d}%`,"%"]])();}],
twodiscount:["बट्टा (छूट)",r=>{const [a,b]=r.pick([[10,20],[20,10],[20,20],[10,10],[30,10],[20,30],[40,10],[50,10],[25,20],[30,20],[40,20],[10,50]]),x=a+b-a*b/100;return[`${a}% और ${b}% की दो क्रमिक छूट किस एक छूट के बराबर हैं?`,x,[a+b,x+3,x-2],`a + b − ab/100 = ${a} + ${b} − ${a*b/100} = ${x}%`,"%"];}],
si:["साधारण ब्याज",r=>{const p=r.int(2,40)*500,R=r.pick([4,5,6,8,10,12]),t=r.int(2,6),i=p*R*t/100;return r.pick([
 ()=>[`₹${p} पर ${R}% वार्षिक दर से ${t} वर्ष का साधारण ब्याज क्या होगा?`,i,[i/t,i+p*R/100,i*2],`${p} × ${R} × ${t} ÷ 100 = ${i}`],
 ()=>[`₹${p} पर ${t} वर्ष का साधारण ब्याज ₹${i} है। वार्षिक दर क्या है?`,R,[R+1,R+2,R*2],`${i} × 100 ÷ (${p} × ${t}) = ${R}%`,"%"],
 ()=>[`₹${p} पर ${R}% वार्षिक साधारण ब्याज से कितने वर्ष में ब्याज ₹${i} होगा?`,t,[t+1,t+2,t*2],`${i} × 100 ÷ (${p} × ${R}) = ${t} वर्ष`," वर्ष"]])();}],
ci:["चक्रवृद्धि ब्याज",r=>{const R=r.pick([5,10,20]),p=r.int(1,20)*400,c=p*R*2/100+p*R*R/10000;return r.pick([
 ()=>[`₹${p} पर ${R}% वार्षिक दर से 2 वर्ष का चक्रवृद्धि ब्याज (वार्षिक संयोजन) क्या होगा?`,c,[p*R*2/100,c+p/100,c*2],`2 साल का साधारण ब्याज ${p*R*2/100} + पहले साल के ब्याज का ब्याज ${p*R*R/10000} = ${c}`],
 ()=>[`₹${p} पर ${R}% वार्षिक दर से 2 वर्ष के चक्रवृद्धि और साधारण ब्याज का अंतर क्या है?`,p*R*R/10000,[p*R/100,p*R*R/5000,p*R*R/10000+5],`अंतर = P × (R/100)² = ${p*R*R/10000}`]])();}],
average:["औसत",r=>{const n=r.int(4,9),a=r.int(15,60),x=a+(n+1)*r.int(1,4),b=(n*a+x)/(n+1);return r.pick([
 ()=>[`${n} संख्याओं का औसत ${a} है। ${x} को जोड़ने पर ${n+1} संख्याओं का औसत क्या होगा?`,b,[b+1,b-1,b+2],`(${n} × ${a} + ${x}) ÷ ${n+1} = ${n*a+x} ÷ ${n+1} = ${b}`],
 ()=>[`${n} संख्याओं का औसत ${a} है। उनका योग क्या है?`,n*a,[n*a+n,n*a-a,n*a+a],`योग = औसत × संख्या = ${a} × ${n} = ${n*a}`],
 ()=>{const m=r.int(8,60);return[`पहली ${m} सम प्राकृतिक संख्याओं का औसत क्या है?`,m+1,[m,m+2,2*m],`पहली n सम संख्याओं का औसत = n + 1 = ${m+1}`];}])();}],
ratio:["अनुपात",r=>{const [x,y]=r.pick([[2,3],[3,5],[3,4],[2,5],[4,5],[5,7],[3,7],[4,7]]),k=r.int(12,150);return r.pick([
 ()=>[`₹${(x+y)*k} को A और B में ${x}:${y} में बाँटा गया। B को कितने रुपये मिले?`,y*k,[x*k,y*k+k,k],`एक हिस्सा ${(x+y)*k} ÷ ${x+y} = ${k}; B = ${y} × ${k} = ${y*k}`],
 ()=>[`दो संख्याओं का अनुपात ${x}:${y} और अंतर ${(y-x)*k} है। बड़ी संख्या क्या है?`,y*k,[x*k,(x+y)*k,y*k+k],`${y-x} हिस्से = ${(y-x)*k}, एक हिस्सा ${k}; ${y} × ${k} = ${y*k}`],
 ()=>{const c=r.int(2,9);return[`${x*c} : ${y*c} :: ${x*k} : ?`,y*k,[x*k+y,y*k+k,(x+y)*k],`${x*c}:${y*c} = ${x}:${y}, इसलिए ${x*k} ÷ ${x} × ${y} = ${y*k}`];}])();}],
work:["समय और कार्य",r=>{const [a,b]=r.pick([[12,24],[10,15],[20,30],[6,12],[15,30],[12,36],[9,18],[40,60],[21,42],[30,45],[24,48],[30,60],[14,35],[18,36],[36,45]]),t=a*b/(a+b);return r.pick([
 ()=>[`A एक काम ${a} दिन में और B ${b} दिन में करता है। दोनों मिलकर कितने दिन में करेंगे?`,t,[(a+b)/2,b-a,t+2],`${a} × ${b} ÷ (${a} + ${b}) = ${t} दिन`," दिन"],
 ()=>[`A और B मिलकर काम ${t} दिन में करते हैं, A अकेला ${a} दिन में। B अकेला कितने दिन में करेगा?`,b,[b-t,a+t,b+5],`${a} × ${t} ÷ (${a} − ${t}) = ${b} दिन`," दिन"]])();}],
menwork:["समय और कार्य",r=>{const m=r.int(3,15)*2,d=r.int(3,12)*2,f=r.pick([2,3]),n=m*f;if(m*d%n)return MATH.menwork[1](r);return[`${m} आदमी एक काम ${d} दिन में करते हैं। ${n} आदमी वही काम कितने दिन में करेंगे?`,m*d/n,[d*f,m*d/n+2,d-1],`${m} × ${d} = ${m*d}; ÷ ${n} = ${m*d/n} दिन`," दिन"];}],
pipe:["नल और टंकी",r=>{const [a,b]=r.pick([[10,15],[12,20],[6,10],[8,12],[15,20],[20,30],[10,30],[12,18],[4,6],[18,24],[24,30]]),t=a*b/(b-a);return[`एक नल टंकी को ${a} घंटे में भरता है और दूसरा उसे ${b} घंटे में खाली करता है। दोनों खुले हों तो खाली टंकी कितने घंटे में भरेगी?`,t,[a+b,b-a,t+5],`${a} × ${b} ÷ (${b} − ${a}) = ${t} घंटे`," घंटे"];}],
train:["चाल, समय और दूरी",r=>{const v=r.pick([36,54,72,90,108]),m=v*5/18,t=r.int(6,24),L=m*t;return r.pick([
 ()=>[`${L} मीटर लंबी ट्रेन ${v} किमी/घंटा से एक खंभे को कितने सेकंड में पार करेगी?`,t,[t+3,t-2,t*2],`${v} × 5/18 = ${m} मी/से; ${L} ÷ ${m} = ${t}`," सेकंड"],
 ()=>{const k=r.int(5,20);return[`${L} मीटर लंबी ट्रेन ${v} किमी/घंटा से ${m*k} मीटर लंबे प्लेटफॉर्म को कितने सेकंड में पार करेगी?`,t+k,[t,k,t+k+4],`(${L} + ${m*k}) ÷ ${m} = ${t+k}`," सेकंड"];},
 ()=>[`${L} मीटर लंबी ट्रेन खंभे को ${t} सेकंड में पार करती है। उसकी चाल कितनी है?`,v,[m,v+18,v-9],`${L} ÷ ${t} = ${m} मी/से; × 18/5 = ${v}`," किमी/घंटा"]])();}],
speed:["चाल, समय और दूरी",r=>{const [a,b]=r.pick([[40,60],[30,60],[60,90],[20,30],[24,40],[30,70],[45,90],[50,75],[36,45],[60,84]]),h=2*a*b/(a+b),s=r.int(6,16)*5,t=r.int(2,9);return r.pick([
 ()=>[`एक व्यक्ति ${a} किमी/घंटा से जाता है और उसी रास्ते ${b} किमी/घंटा से लौटता है। पूरी यात्रा की औसत चाल क्या है?`,h,[(a+b)/2,h+4,h-3],`2ab ÷ (a + b) = 2 × ${a} × ${b} ÷ ${a+b} = ${h}`," किमी/घंटा"],
 ()=>[`एक कार ${s} किमी/घंटा की चाल से ${t} घंटे में कितनी दूरी तय करेगी?`,s*t,[s*(t+1),s*t-s/5,s+t],`दूरी = चाल × समय = ${s} × ${t} = ${s*t}`," किमी"]])();}],
boat:["नाव और धारा",r=>{const u=r.int(6,20),s=r.int(1,5);return r.pick([
 ()=>[`नाव की धारा की दिशा में चाल ${u+s} किमी/घंटा और विपरीत दिशा में ${u-s} किमी/घंटा है। शांत जल में नाव की चाल क्या है?`,u,[s,u+s,u+1],`(${u+s} + ${u-s}) ÷ 2 = ${u}`," किमी/घंटा"],
 ()=>{const t=r.int(2,5);return[`शांत जल में नाव की चाल ${u} और धारा की चाल ${s} किमी/घंटा है। धारा की दिशा में ${t} घंटे में नाव कितनी दूर जाएगी?`,(u+s)*t,[(u-s)*t,u*t,(u+s)*t+t],`(${u} + ${s}) × ${t} = ${(u+s)*t}`," किमी"];}])();}],
lcmhcf:["LCM और HCF",r=>{const h=r.int(2,12),[x,y]=r.pick([[2,3],[3,4],[2,5],[3,5],[4,5],[5,6],[4,7],[5,7],[3,7]]),a=h*x,b=h*y,l=h*x*y;return r.pick([
 ()=>[`${a} और ${b} का लघुत्तम समापवर्त्य (LCM) क्या है?`,l,[a*b===l?l*2:a*b,h===1?l+1:h,l+a],`HCF ${h}; ${a} × ${b} ÷ ${h} = ${l}`],
 ()=>[`${a} और ${b} का महत्तम समापवर्तक (HCF) क्या है?`,h,[l,h*2,h+1],`${a} = ${h} × ${x}, ${b} = ${h} × ${y}`],
 ()=>[`दो संख्याओं का HCF ${h} और LCM ${l} है। एक संख्या ${a} हो तो दूसरी क्या है?`,b,[a+h,l/x+h,l-a],`HCF × LCM = दोनों का गुणनफल; ${h} × ${l} ÷ ${a} = ${b}`]])();}],
bodmas:["सरलीकरण",r=>{const a=r.int(6,25),b=r.int(3,12),c=r.int(20,150),d=r.int(2,9),k=r.int(3,15);return r.pick([
 ()=>{const v=a*b+c-k;return[`${a} × ${b} + ${c} − ${d*k} ÷ ${d} = ?`,v,[a*b+c,v+d,v+10],`पहले × और ÷: ${a*b} + ${c} − ${k} = ${v}`];},
 ()=>{const v=(a+b)*d-k;return[`(${a} + ${b}) × ${d} − ${k} = ?`,v,[a+b*d-k,v+k,v+10],`पहले कोष्ठक: ${a+b} × ${d} = ${(a+b)*d}; − ${k} = ${v}`];}])();}],
square:["वर्ग और वर्गमूल",r=>{const n=r.int(12,45);return r.pick([
 ()=>[`√${n*n} का मान क्या है?`,n,[n+2,n-2,n+10],`${n} × ${n} = ${n*n}`],
 ()=>[`${n} का वर्ग क्या है?`,n*n,[n*n+10,n*n-20,n*(n+1)],`${n} × ${n} = ${n*n}`],
 ()=>{const c=r.int(5,15);return[`${c*c*c} का घनमूल क्या है?`,c,[c+1,c+2,c-1],`${c} × ${c} × ${c} = ${c*c*c}`];}])();}],
area:["क्षेत्रफल और परिमाप",r=>{const l=r.int(8,40),b=r.int(4,l-2),s=r.int(6,35),k=r.int(1,6)*7;return r.pick([
 ()=>[`${l} मीटर लंबे और ${b} मीटर चौड़े आयत का क्षेत्रफल क्या है?`,l*b,[2*(l+b),l*b+l,l+b],`${l} × ${b} = ${l*b}`," वर्ग मीटर"],
 ()=>[`${l} मीटर लंबे और ${b} मीटर चौड़े आयत का परिमाप क्या है?`,2*(l+b),[l*b,l+b,2*(l+b)+4],`2 × (${l} + ${b}) = ${2*(l+b)}`," मीटर"],
 ()=>[`एक वर्ग का परिमाप ${4*s} सेमी है। उसका क्षेत्रफल क्या है?`,s*s,[4*s,s*s+s,2*s*s],`भुजा ${4*s} ÷ 4 = ${s}; ${s}² = ${s*s}`," वर्ग सेमी"],
 ()=>[`${k} सेमी त्रिज्या वाले वृत्त का क्षेत्रफल क्या है? (π = 22/7)`,22*k*k/7,[44*k/7,44*k*k/7,22*k*k/7+22],`22/7 × ${k} × ${k} = ${22*k*k/7}`," वर्ग सेमी"],
 ()=>[`${k} सेमी त्रिज्या वाले वृत्त की परिधि क्या है? (π = 22/7)`,44*k/7,[22*k*k/7===44*k/7?44*k/7+11:22*k*k/7,22*k/7,44*k/7+4],`2 × 22/7 × ${k} = ${44*k/7}`," सेमी"]])();}],
volume:["आयतन",r=>{const a=r.int(3,15),l=r.int(6,20),b=r.int(3,12),h=r.int(2,10);return r.pick([
 ()=>[`${a} सेमी भुजा वाले घन का आयतन क्या है?`,a**3,[6*a*a===a**3?a**3+a:6*a*a,a*a,a**3+a],`${a}³ = ${a**3}`," घन सेमी"],
 ()=>[`${a} सेमी भुजा वाले घन का संपूर्ण पृष्ठीय क्षेत्रफल क्या है?`,6*a*a,[a**3===6*a*a?6*a*a+a:a**3,4*a*a,6*a],`6 × ${a}² = ${6*a*a}`," वर्ग सेमी"],
 ()=>[`${l} × ${b} × ${h} सेमी के घनाभ का आयतन क्या है?`,l*b*h,[2*(l*b+b*h+h*l),l*b*h+l,l*b+h],`${l} × ${b} × ${h} = ${l*b*h}`," घन सेमी"]])();}],
number:["संख्या पद्धति",r=>{const d=r.int(6,19),q=r.int(12,60),m=r.int(1,d-1),n=r.int(10,50);return r.pick([
 ()=>[`${d*q+m} को ${d} से भाग देने पर शेषफल क्या होगा?`,m,[m+1,d-m===m?m+2:d-m,m+3],`${d} × ${q} = ${d*q}; ${d*q+m} − ${d*q} = ${m}`],
 ()=>[`1 से ${n} तक की प्राकृतिक संख्याओं का योग क्या है?`,n*(n+1)/2,[n*(n-1)/2,n*(n+1),n*n],`n(n + 1) ÷ 2 = ${n} × ${n+1} ÷ 2 = ${n*(n+1)/2}`],
 ()=>[`दो संख्याओं का योग ${2*q+d} और अंतर ${d} है। बड़ी संख्या क्या है?`,q+d,[q,q+d+2,2*q],`(${2*q+d} + ${d}) ÷ 2 = ${q+d}`]])();}],
partner:["साझेदारी",r=>{const [x,y]=r.pick([[2,3],[3,4],[3,5],[4,5],[5,6],[1,2],[1,3],[2,5]]),c=r.int(2,12)*1000,k=r.int(5,60)*20;return[`A ने ₹${x*c} और B ने ₹${y*c} एक साल के लिए लगाए। कुल लाभ ₹${(x+y)*k} में A का हिस्सा कितना है?`,x*k,[y*k,x*k+k,(x+y)*k/2],`अनुपात ${x}:${y}; ${(x+y)*k} × ${x}/${x+y} = ${x*k}`];}],
age:["आयु संबंधी प्रश्न",r=>{const s=r.int(6,18),k=r.pick([3,4]),y=r.int(3,9);return[`पिता की आयु पुत्र की आयु की ${k} गुनी है और दोनों की आयु का योग ${s*(k+1)} वर्ष है। ${y} वर्ष बाद पुत्र की आयु क्या होगी?`,s+y,[s,s*k+y,s+y+2],`पुत्र ${s*(k+1)} ÷ ${k+1} = ${s}; ${y} वर्ष बाद ${s+y}`," वर्ष"];}],
/* the kinds below are only in "hard" papers */
algebra:["बीजगणित",r=>{const k=r.int(3,12),a=r.int(3,15),b=r.int(2,12);return r.pick([
 ()=>[`यदि x + 1/x = ${k} है, तो x² + 1/x² का मान क्या है?`,k*k-2,[k*k,k*k+2,k*k-4],`वर्ग करने पर ${k}² − 2 = ${k*k-2}`],
 ()=>[`यदि x + 1/x = ${k} है, तो x³ + 1/x³ का मान क्या है?`,k**3-3*k,[k**3,k**3+3*k,k**3-k],`k³ − 3k = ${k**3} − ${3*k} = ${k**3-3*k}`],
 ()=>[`यदि a + b = ${a+b} और ab = ${a*b} है, तो a² + b² का मान क्या है?`,a*a+b*b,[(a+b)**2,(a+b)**2-a*b,a*a+b*b+2],`(a + b)² − 2ab = ${(a+b)**2} − ${2*a*b} = ${a*a+b*b}`],
 ()=>[`यदि ${b}x + ${a} = ${b*k+a} है, तो x का मान क्या है?`,k,[k+1,k+2,k-1],`x = (${b*k+a} − ${a}) ÷ ${b} = ${k}`]])();}],
trig:["त्रिकोणमिति",r=>r.pick([
 ()=>{const [q,x,w]=r.pick([["sin 30°","1/2",["√3/2","1/√2","1"]],["cos 60°","1/2",["√3/2","1/√2","0"]],["tan 45°","1",["0","√3","1/√3"]],["tan 60°","√3",["1/√3","1","√3/2"]],["sin 60°","√3/2",["1/2","1/√2","√3"]],["cos 30°","√3/2",["1/2","1/√2","1/√3"]],["tan 30°","1/√3",["√3","1","1/2"]],["sin 45°","1/√2",["1/2","√3/2","1"]],["sec 60°","2",["1/2","√2","2/√3"]],["cos 90°","0",["1","1/2","−1"]]]);return[`${q} का मान क्या है?`,x,w,`मानक कोण: ${q} = ${x}`];},
 ()=>{const [a,b,c]=r.pick([[3,4,5],[5,12,13],[8,15,17],[7,24,25],[20,21,29],[9,40,41]]);return r.pick([()=>[`यदि sin θ = ${a}/${c} और θ न्यून कोण है, तो tan θ का मान क्या है?`,`${a}/${b}`,[`${b}/${a}`,`${b}/${c}`,`${c}/${b}`],`आधार = √(${c}² − ${a}²) = ${b}; tan = लंब ÷ आधार`],()=>[`यदि tan θ = ${a}/${b} और θ न्यून कोण है, तो cos θ का मान क्या है?`,`${b}/${c}`,[`${a}/${c}`,`${c}/${b}`,`${b}/${a}`],`कर्ण = √(${a}² + ${b}²) = ${c}; cos = आधार ÷ कर्ण`]])();},
 ()=>{const d=r.int(11,40);return[`sin² ${d}° + sin² ${90-d}° का मान क्या है?`,"1",["0","2","1/2"],`sin ${90-d}° = cos ${d}°, और sin² + cos² = 1`];}])()],
geometry:["ज्यामिति",r=>{const a=r.int(35,80),b=r.int(30,85),n=r.pick([5,6,8,9,10,12]);return r.pick([
 ()=>[`एक त्रिभुज के दो कोण ${a}° और ${b}° हैं। तीसरा कोण क्या है?`,180-a-b,[180-a-b+10,a+b,190-a-b+5],`180 − ${a} − ${b} = ${180-a-b}`,"°"],
 ()=>[`${n} भुजाओं वाले सम बहुभुज का प्रत्येक आंतरिक कोण कितना होता है?`,180-360/n,[360/n,180-360/n+6,180-360/n-12],`180 − 360/${n} = ${180-360/n}`,"°"],
 ()=>{const [x,y,z]=r.pick([[3,4,5],[5,12,13],[8,15,17],[7,24,25],[6,8,10],[9,12,15]]);return[`एक वृत्त की त्रिज्या ${z} सेमी है। केंद्र से ${x} सेमी दूर जीवा की लंबाई क्या है?`,2*y,[y,2*x,2*z],`आधी जीवा = √(${z}² − ${x}²) = ${y}; पूरी = ${2*y}`," सेमी"];},
 ()=>[`वृत्त में एक चाप केंद्र पर ${2*a}° का कोण बनाता है। वही चाप वृत्त के शेष भाग पर कितना कोण बनाएगा?`,a,[2*a,180-a===a?a+5:180-a,a+10],`परिधि का कोण = केंद्र के कोण का आधा = ${a}`,"°"]])();}],
stats:["माध्यिका और बहुलक",r=>{const m=r.int(12,50),s=[m-r.int(6,9),m-r.int(1,5),m,m+r.int(1,5),m+r.int(6,9)];return r.pick([
 ()=>[`${r.shuffle(s).join(", ")} की माध्यिका क्या है?`,m,[s[1],s[3],s[4]],`क्रम में: ${s.join(", ")}; बीच की संख्या ${m}`],
 ()=>[`${r.shuffle([...s,m]).join(", ")} का बहुलक क्या है?`,m,[s[0],s[1],s[3]],`सबसे अधिक बार ${m} आया है`]])();}]
};
const HARD=["algebra","trig","geometry","stats"];
/* ---- Reasoning ---- */
const L=n=>String.fromCharCode(65+((n-1)%26+26)%26),P=c=>c.charCodeAt(0)-64;
const WORDS="CAT DOG SUN PEN BOOK TREE MILK RAIN FISH BALL STAR LAMP DESK ROSE BAG CUP BUS MAP KING GOLD SHIP HAND BIRD DOOR NOTE FARM WIND COLD RAIL ROAD BANK TEAM GAME PARK".split(" ");
const DIRS=["उत्तर","पूर्व","दक्षिण","पश्चिम"],DAYS=["रविवार","सोमवार","मंगलवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"];
/* word analogies: every pair of a row has the same relation */
const PAIRS=[["राजधानी",["भारत","नई दिल्ली"],["जापान","टोक्यो"],["नेपाल","काठमांडू"],["फ़्रांस","पेरिस"],["रूस","मॉस्को"],["बांग्लादेश","ढाका"],["चीन","बीजिंग"]],
["बच्चा",["गाय","बछड़ा"],["कुत्ता","पिल्ला"],["शेर","शावक"],["बकरी","मेमना"],["मुर्गी","चूज़ा"]],
["काम करने की जगह",["डॉक्टर","अस्पताल"],["शिक्षक","विद्यालय"],["वकील","न्यायालय"],["रसोइया","रसोई"],["किसान","खेत"]],
["औज़ार",["दर्ज़ी","सुई"],["लेखक","कलम"],["लकड़हारा","कुल्हाड़ी"],["चित्रकार","कूची"],["नाई","कैंची"]],
["मापने का यंत्र",["तापमान","थर्मामीटर"],["वायुदाब","बैरोमीटर"],["भूकंप","सीस्मोग्राफ"],["धारा","अमीटर"],["दूध की शुद्धता","लैक्टोमीटर"]],
["विलोम",["दिन","रात"],["गर्म","ठंडा"],["ऊपर","नीचे"],["लाभ","हानि"],["जीत","हार"],["मित्र","शत्रु"]]];
const ODDS=[["फल",["आम","केला","सेब","अमरूद","अंगूर"],["आलू","गोभी","पालक"]],["ग्रह",["मंगल","शुक्र","बुध","शनि","बृहस्पति"],["चंद्रमा","सूर्य"]],["धातु",["लोहा","ताँबा","सोना","चाँदी","एल्युमिनियम"],["हीरा","कोयला"]],
["स्तनधारी",["गाय","शेर","व्हेल","चमगादड़","हाथी"],["मगरमच्छ","कौआ","मेंढक"]],["नदी",["गंगा","यमुना","गोदावरी","कावेरी","नर्मदा"],["हिमालय","चिल्का"]],["राज्य",["बिहार","केरल","पंजाब","असम","गुजरात"],["पटना","जयपुर","लखनऊ"]],
["इनपुट डिवाइस",["माउस","कीबोर्ड","स्कैनर","जॉयस्टिक"],["प्रिंटर","स्पीकर"]],["30 दिन वाला महीना",["अप्रैल","जून","सितंबर","नवंबर"],["जुलाई","मार्च","अगस्त"]],["तार वाला वाद्य यंत्र",["सितार","वीणा","सरोद","गिटार"],["तबला","बाँसुरी"]],["खेल जिसमें गेंद लगती है",["क्रिकेट","फ़ुटबॉल","हॉकी","टेनिस"],["शतरंज","कुश्ती"]]];
/* relation of the first person to the second, worked out by hand */
const BLOOD=[["A, B का पिता है और B, C की माता है। A, C का क्या है?","नाना",["दादा","पिता","मामा"],"माता का पिता = नाना"],["A, B का भाई है और B, C का पिता है। A, C का क्या है?","चाचा/ताऊ",["मामा","दादा","भाई"],"पिता का भाई"],
["A, B की बहन है और B, C की माता है। A, C की क्या है?","मौसी",["बुआ","नानी","चाची"],"माता की बहन = मौसी"],["A, B की बहन है और B, C का पिता है। A, C की क्या है?","बुआ",["मौसी","चाची","दादी"],"पिता की बहन = बुआ"],
["A, B का भाई है और B, C की माता है। A, C का क्या है?","मामा",["चाचा","नाना","मौसा"],"माता का भाई = मामा"],["A, B की माता है और B, C का पिता है। A, C की क्या है?","दादी",["नानी","बुआ","माता"],"पिता की माता = दादी"],
["A, B की माता है और B, C की माता है। A, C की क्या है?","नानी",["दादी","मौसी","बुआ"],"माता की माता = नानी"],["A, B का पुत्र है और B, C का पुत्र है। A, C का क्या है?","पोता",["पुत्र","भतीजा","नाती"],"पुत्र का पुत्र = पोता"],
["एक पुरुष की ओर इशारा करके सीमा ने कहा, 'इनकी माता मेरी माता की इकलौती पुत्री हैं।' सीमा उस पुरुष की क्या है?","माता",["बहन","मौसी","पुत्री"],"माता की इकलौती पुत्री स्वयं सीमा है"],["एक फ़ोटो की ओर इशारा करके राम ने कहा, 'यह मेरे पिता के इकलौते पुत्र का पुत्र है।' फ़ोटो में राम का कौन है?","पुत्र",["भाई","भतीजा","पिता"],"पिता का इकलौता पुत्र स्वयं राम है"],
["A की पत्नी B है और B का भाई C है। C, A का क्या है?","साला",["जीजा","भाई","देवर"],"पत्नी का भाई = साला"],["A, B का पति है और C, B की बहन है। C, A की क्या है?","साली",["भाभी","ननद","बहन"],"पत्नी की बहन = साली"]];
/* syllogisms: which conclusions follow */
const SETS=[["कुत्ते","जानवर","जीव"],["गुलाब","फूल","पौधे"],["कलम","पेंसिल","किताबें"],["लड़के","खिलाड़ी","छात्र"],["कुर्सियाँ","मेज़ें","लकड़ियाँ"],["तोते","पक्षी","प्राणी"]];
const SYL=[["सभी {a} {b} हैं।","सभी {b} {c} हैं।","सभी {a} {c} हैं।","सभी {c} {a} हैं।",0],["सभी {a} {b} हैं।","कोई {b} {c} नहीं है।","सभी {a} {c} हैं।","कोई {a} {c} नहीं है।",1],["सभी {a} {b} हैं।","सभी {b} {c} हैं।","कुछ {c} {a} हैं।","सभी {a} {c} हैं।",2],["कुछ {a} {b} हैं।","कुछ {b} {c} हैं।","सभी {a} {c} हैं।","सभी {c} {a} हैं।",3],["कुछ {a} {b} हैं।","सभी {b} {c} हैं।","कुछ {a} {c} हैं।","सभी {a} {c} हैं।",0],["सभी {a} {b} हैं।","कुछ {a} {c} हैं।","कोई {b} {c} नहीं है।","कुछ {b} {c} हैं।",1]];
const REASONING={
series:["संख्या श्रृंखला",r=>{const a=r.int(2,25),d=r.int(3,14),k=r.int(1,4),m=r.pick([2,3]),s=[],w=r.int(0,5);let why;for(let i=0;i<6;i++)s.push(w===0?a+d*i:w===1?(a%5+2)*m**i:w===2?(a%8+2+i)**2:w===3?a+k*i*(i+1)/2:w===4?(a%4+1+i)**3:(a%6+2+i)**2+1);
why=[`हर बार ${d} जुड़ता है`,`हर बार ${m} से गुणा`,"लगातार संख्याओं के वर्ग",`अंतर ${k}, ${2*k}, ${3*k}, ${4*k}, ${5*k}`,"लगातार संख्याओं के घन","लगातार वर्ग + 1"][w];const x=s[5],g=x-s[4];return[`श्रृंखला में ? की जगह क्या आएगा? ${s.slice(0,5).join(", ")}, ?`,x,[x+Math.max(1,Math.round(g/5)),x-Math.max(1,Math.round(g/4)),x+Math.max(3,Math.round(g/3))],`${why}, अगली संख्या ${x}`];}],
letters:["अक्षर श्रृंखला",r=>{const st=r.int(2,5),a=r.int(1,26-st*4),back=r.pick([true,false]);let n=[0,1,2,3,4].map(i=>a+st*i);if(back)n=n.reverse();const x=n[4];return[`श्रृंखला पूरी करें: ${n.slice(0,4).map(L).join(", ")}, ?`,L(x),[L(x+1),L(x-1),L(x+2)],`हर अक्षर ${st} स्थान ${back?"पीछे":"आगे"}, इसलिए ${L(x)}`];}],
pairs:["अक्षर श्रृंखला",r=>{const s=r.int(1,3),t=r.int(1,3),a=r.int(1,26-4*s),b=r.int(1+4*t,26),f=i=>L(a+s*i)+L(b-t*i);return[`श्रृंखला पूरी करें: ${[0,1,2,3].map(f).join(", ")}, ?`,f(4),[L(a+s*4)+L(b-t*4+1),L(a+s*4+1)+L(b-t*4),L(a+s*3)+L(b-t*4)],`पहला अक्षर +${s}, दूसरा −${t}, इसलिए ${f(4)}`];}],
code:["कोडिंग-डिकोडिंग",r=>{const [a,b]=r.shuffle(WORDS),k=r.pick([1,2,3,-1,-2]),e=(w,j)=>[...w].map(c=>L(P(c)+j)).join("");return[`यदि ${a} को ${e(a,k)} लिखा जाता है, तो ${b} को क्या लिखा जाएगा?`,e(b,k),[e(b,k>0?k+1:k-1),e(b,-k),[...e(b,k)].reverse().join("")],`हर अक्षर ${Math.abs(k)} स्थान ${k>0?"आगे":"पीछे"}`];}],
codeopp:["कोडिंग-डिकोडिंग",r=>{const [a,b]=r.shuffle(WORDS),e=w=>[...w].map(c=>L(27-P(c))).join(""),x=e(b);return[`यदि ${a} को ${e(a)} लिखा जाता है, तो ${b} को क्या लिखा जाएगा?`,x,[[...x].map(c=>L(P(c)+1)).join(""),[...x].map(c=>L(P(c)-1)).join(""),[...b].map(c=>L(P(c)+1)).join("")],"हर अक्षर की जगह विपरीत अक्षर (A↔Z, B↔Y; स्थानों का जोड़ 27)"];}],
codesum:["कोडिंग-डिकोडिंग",r=>{const [a,b]=r.shuffle(WORDS),v=w=>[...w].reduce((s,c)=>s+P(c),0),x=v(b);return[`यदि A = 1, B = 2 … Z = 26 और ${a} = ${v(a)} है, तो ${b} = ?`,x,[x+1,x-2,x+3],[...b].map(c=>P(c)).join(" + ")+` = ${x}`];}],
position:["वर्णमाला क्रम",r=>{const n=r.int(4,23);return r.pick([()=>[`अंग्रेज़ी वर्णमाला में दाएँ से ${n}वाँ अक्षर कौन-सा है?`,L(27-n),[L(n),L(26-n),L(28-n),L(29-n)],`बाएँ से 27 − ${n} = ${27-n}वाँ = ${L(27-n)}`],()=>[`अंग्रेज़ी वर्णमाला में ${L(n)} का विपरीत अक्षर कौन-सा है?`,L(27-n),[L(26-n),L(28-n),L(29-n)],`${n} + ${27-n} = 27`]])();}],
rank:["क्रम और रैंकिंग",r=>{const a=r.int(7,25),b=r.int(7,25),n=a+b-1;return r.pick([
 ()=>[`एक पंक्ति में रवि बाएँ से ${a}वें और दाएँ से ${b}वें स्थान पर है। पंक्ति में कुल कितने लोग हैं?`,n,[n+1,n+2,n-1],`${a} + ${b} − 1 = ${n}`],
 ()=>[`${n} छात्रों की कक्षा में मोहन ऊपर से ${a}वें स्थान पर है। नीचे से उसका स्थान क्या है?`,b,[b-1,b+1,b+2],`${n} − ${a} + 1 = ${b}`,"वाँ"]])();}],
facing:["दिशा ज्ञान",r=>{let d=r.int(0,3);const f=DIRS[d],t=[r.pick([1,-1]),r.pick([1,-1]),r.pick([1,-1])];for(const x of t)d=(d+x+4)%4;const g=x=>x>0?"दाएँ":"बाएँ";return[`राधा का मुँह ${f} की ओर है। वह ${g(t[0])}, फिर ${g(t[1])}, फिर ${g(t[2])} मुड़ती है। अब उसका मुँह किस दिशा में है?`,DIRS[d],DIRS.filter(x=>x!==DIRS[d]),"एक दायाँ और एक बायाँ मोड़ आपस में कट जाते हैं; बचे मोड़ से दिशा "+DIRS[d]];}],
distance:["दिशा ज्ञान",r=>{const [a,b,c]=r.pick([[3,4,5],[6,8,10],[5,12,13],[8,15,17],[9,12,15],[12,16,20],[7,24,25],[15,20,25]]),d=r.int(0,3),t=r.pick(["दाएँ","बाएँ"]),[x,y]=r.shuffle([a,b]);return[`श्याम ${DIRS[d]} की ओर ${x} किमी चलता है, फिर ${t} मुड़कर ${y} किमी चलता है। वह शुरुआती बिंदु से कितनी दूर है?`,c,[a+b,b-a,c+2],`√(${x}² + ${y}²) = √${c*c} = ${c}`," किमी"];}],
shadow:["दिशा ज्ञान",r=>r.pick([()=>["सूर्योदय के समय एक खंभे की छाया किस दिशा में पड़ेगी?","पश्चिम",["पूर्व","उत्तर","दक्षिण"],"सुबह सूर्य पूर्व में, छाया पश्चिम में"],()=>["सूर्यास्त के समय एक खंभे की छाया किस दिशा में पड़ेगी?","पूर्व",["पश्चिम","उत्तर","दक्षिण"],"शाम को सूर्य पश्चिम में, छाया पूर्व में"],()=>["सुबह सूर्योदय के बाद अमित सूर्य की ओर मुँह करके खड़ा है। उसके दाएँ हाथ पर कौन-सी दिशा है?","दक्षिण",["उत्तर","पश्चिम","पूर्व"],"पूर्व की ओर मुँह हो तो दाएँ दक्षिण, बाएँ उत्तर"]])()],
blood:["रक्त संबंध",r=>r.pick(BLOOD)],
analogy:["सादृश्यता",r=>{const g=r.pick(PAIRS),[p,q,...o]=r.shuffle(g.slice(1));return[`${p[0]} : ${p[1]} :: ${q[0]} : ?`,q[1],r.shuffle(o).slice(0,3).map(x=>x[1]),`संबंध: ${g[0]}`];}],
numanalogy:["सादृश्यता",r=>{const [a,b]=r.shuffle([3,4,5,6,7,8,9,11,12]),f=r.pick([[x=>x*x,"वर्ग"],[x=>x*x+1,"वर्ग + 1"],[x=>x*x-1,"वर्ग − 1"],[x=>x*x+x,"वर्ग + वही संख्या"],[x=>x**3,"घन"]]),x=f[0](b);return[`${a} : ${f[0](a)} :: ${b} : ?`,x,[x+b,x-2,x+3],`संबंध: ${f[1]}; ${b} → ${x}`];}],
odd:["विषम चुनें",r=>{const g=r.pick(ODDS),x=r.pick(g[2]);return["बाकी तीनों से अलग कौन है?",x,r.shuffle(g[1]).slice(0,3),`बाकी तीनों: ${g[0]}`];}],
oddnum:["विषम चुनें",r=>{const s=r.shuffle([11,13,17,19,23,29,31,37,41,43,47,53,59]).slice(0,3),x=r.pick([21,27,33,39,51,57,63,69]);return["बाकी तीनों से अलग संख्या कौन-सी है?",String(x),s.map(String),`बाकी अभाज्य हैं, ${x} = 3 × ${x/3}`];}],
day:["कैलेंडर",r=>{const d=r.int(0,6),n=r.int(10,99),x=DAYS[(d+n)%7];return[`यदि आज ${DAYS[d]} है, तो ${n} दिन बाद कौन-सा दिन होगा?`,x,r.shuffle(DAYS.filter(y=>y!==x)).slice(0,3),`${n} ÷ 7 का शेष ${n%7}; ${DAYS[d]} + ${n%7} = ${x}`];}],
clock:["घड़ी",r=>{const h=r.int(1,11),m=r.pick([0,20,40]);let a=Math.abs(30*h-5.5*m);if(a>180)a=360-a;return[`${h} बजकर ${m} मिनट पर घड़ी की सुइयों के बीच का (छोटा) कोण कितना होगा?`.replace(" बजकर 0 मिनट पर"," बजे"),a,[a+10,a>20?a-10:a+20,a+30],`|30 × ${h} − 5.5 × ${m}|`+(Math.abs(30*h-5.5*m)>180?", 360 में से घटाकर":"")+` = ${a}°`,"°"];}],
symbols:["गणितीय संक्रियाएँ",r=>{const a=r.int(4,15),b=r.int(2,9),c=r.int(3,20),d=r.int(2,6),v=a*b+c-d;return[`यदि '+' का अर्थ '×', '−' का अर्थ '+' और '×' का अर्थ '−' हो, तो ${a} + ${b} − ${c} × ${d} = ?`,v,[a+b-c*d,a*b+c+d,v+b],`${a} × ${b} + ${c} − ${d} = ${v}`];}],
syllogism:["न्याय निगमन",r=>{const [a,b,c]=r.pick(SETS),[p,q,x,y,k]=r.pick(SYL),f=s=>s.replace("{a}",a).replace("{b}",b).replace("{c}",c),o=["केवल निष्कर्ष I सही है","केवल निष्कर्ष II सही है","I और II दोनों सही हैं","न I सही है, न II"];return[`कथन: ${f(p)} ${f(q)} निष्कर्ष: I. ${f(x)} II. ${f(y)}`,o[k],o.filter((_,i)=>i!==k),"कथनों को सच मानकर वेन आरेख बनाइए; "+o[k]];}],
missing:["लुप्त संख्या",r=>{const f=r.pick([[(x,y)=>x*y,"पहली × दूसरी"],[(x,y)=>x+y,"पहली + दूसरी"],[(x,y)=>x*x+y,"पहली² + दूसरी"],[(x,y)=>2*x+y,"2 × पहली + दूसरी"]]),n=r.shuffle([2,3,4,5,6,7,8,9]),g=i=>`(${n[i]}, ${n[i+1]}, ${f[0](n[i],n[i+1])})`,x=f[0](n[4],n[5]);return[`? की जगह क्या आएगा? ${g(0)}, ${g(2)}, (${n[4]}, ${n[5]}, ?)`,x,[x+2,x-1,x+n[4]],`तीसरी संख्या = ${f[1]} = ${x}`];}]
};
/* ---- Graphs and tables: small data sets drawn as text, one per line ---- */
const PUPILS=["राम","सीमा","अमित","पूजा","रवि","नेहा","मोहन","किरण"],WEEKDAYS=["सोमवार","मंगलवार","बुधवार","गुरुवार","शुक्रवार"];
function dataset(r,labels,step,lo,hi){const pool=[];for(let v=lo;v<=hi;v++)pool.push(v*step);const v=r.shuffle(pool).slice(0,labels.length);for(let i=0;v.reduce((a,b)=>a+b,0)%labels.length&&i<99;i++)v[0]=r.pick(pool.filter(x=>!v.includes(x)));return v;}
function ask(r,head,labels,v,bar,unit){const show=head+"\n"+labels.map((l,i)=>`${l}: ${bar?"▇".repeat(Math.round(v[i]/bar))+" ":""}${v[i]}`).join("\n")+"\n",sum=v.reduce((a,b)=>a+b,0),max=Math.max(...v),min=Math.min(...v),i=r.int(0,labels.length-1),j=(i+r.int(1,labels.length-1))%labels.length,[a,b]=v[i]>v[j]?[i,j]:[j,i],n=labels.length,others=x=>r.shuffle(labels.filter(l=>l!==x)).slice(0,3),list=[
 ()=>[show+"सबसे ज़्यादा किसका है?",labels[v.indexOf(max)],others(labels[v.indexOf(max)]),`सबसे बड़ी संख्या ${max}`],
 ()=>[show+"सबसे कम किसका है?",labels[v.indexOf(min)],others(labels[v.indexOf(min)]),`सबसे छोटी संख्या ${min}`],
 ()=>[show+"सबका कुल जोड़ कितना है?",sum,[sum+10,sum-10,sum+20],`${v.join(" + ")} = ${sum}`],
 ()=>[show+`${labels[a]} और ${labels[b]} में कितना अंतर है?`,v[a]-v[b],[v[a]-v[b]+5,v[a]-v[b]+10,v[a]],`${v[a]} − ${v[b]} = ${v[a]-v[b]}`]];
if(sum%n===0)list.push(()=>[show+"औसत कितना है?",sum/n,[sum/n+5,sum/n-5,sum/n+10],`${sum} ÷ ${n} = ${sum/n}`]);return r.pick(list)();}
const DATA={
table:["तालिका",r=>{const l=r.shuffle(PUPILS).slice(0,5);return ask(r,r.pick(["तालिका: परीक्षा में छात्रों के अंक","तालिका: एक महीने में बेचे गए मोबाइल","तालिका: पौधे लगाने के अभियान में लगाए गए पौधे"]),l,dataset(r,l,1,21,95),0);}],
graph:["ग्राफ",r=>ask(r,r.pick(["ग्राफ: दुकान पर हर दिन आए ग्राहक","ग्राफ: पुस्तकालय से हर दिन ली गई किताबें","ग्राफ: डेयरी में हर दिन आया दूध (लीटर)"]),WEEKDAYS,dataset(r,WEEKDAYS,10,2,11),10)]};
const KINDS={math:MATH,reasoning:REASONING,data:DATA};
/* One made question; its id carries the kind and seed, so "revise mistakes" can make it again. */
function make(subject,kind,seed){const k=Object.prototype.hasOwnProperty.call(KINDS,subject)&&Object.prototype.hasOwnProperty.call(KINDS[subject],kind)?KINDS[subject][kind]:null;if(!k)return null;const r=rand(subject+kind+seed);return{id:`g:${subject}:${kind}:${seed}`,s:subject,t:k[0],h:"",...finish(r,k[1](r))};}
/* n made questions: the kinds take turns, and no question repeats in the paper. */
function made(subject,n,seed,hard,seen=new Set()){const kinds=rand(seed+subject).shuffle(Object.keys(KINDS[subject]).filter(k=>hard||!HARD.includes(k))),out=[];for(let i=0;out.length<n&&i<n*40;i++){const kind=kinds[i%kinds.length],q=make(subject,kind,`${seed}-${i}`),key=q.q+"|"+(/^बाकी तीनों/.test(q.q)?q.o[q.a]:"");if(seen.has(key))continue;seen.add(key);out.push(q);}
const order=new Map(kinds.map((k,i)=>[k,i]));return out.sort((a,b)=>order.get(a.id.split(":")[2])-order.get(b.id.split(":")[2]));}
/* The checked bank: {gk:[[question, right, wrong, wrong, wrong, reason], …], …} → questions with their options mixed. */
let cache=null;
function bank(){if(cache)return cache;const raw=root.ExamAddaPaperBank||{},out={gk:[],hindi:[],science:[],computer:[],english:[],rajasthan:[],up:[],bihar:[],mp:[],haryana:[],law:[],passage:[]};for(const s of Object.keys(out))for(const x of Array.isArray(raw[s])?raw[s]:[]){const id="p"+hash(x[0]).toString(36),r=rand(id),o=r.shuffle(x.slice(1,5));out[s].push({id,s,t:"",h:"",q:x[0],o,a:o.indexOf(x[1]),e:x[5]});}return cache=out;}
function school(){if(schools)return schools;const raw=root.ExamSchoolBank||{};schools={};for(const x of SCHOOL)for(const s of Object.keys(x.sections[0].mix))schools[s]=(Array.isArray(raw[s])?raw[s]:[]).map(x=>{const id="p"+hash(x[0]).toString(36),r=rand(id),o=r.shuffle(x.slice(1,5));return{id,s,t:x[6],h:"",q:x[0],o,a:o.indexOf(x[1]),e:x[5],ch:x[7]};});return schools;}
let schools=null;
function find(id){const m=/^g:(math|reasoning|data):([a-z]+):([\w-]{1,60})$/.exec(id);if(m)return make(m[1],m[2],m[3]);for(const l of [...Object.values(bank()),...Object.values(school())])for(const q of l)if(q.id===id)return q;return null;}
const about=q=>q.q.split('" ')[0];
const MIN_CHAPTER=10;
/* "ssc-gd.0" is the full paper, "ssc-gd.2" only its second subject: that part's questions (10 at least), its share of the time and its marking. */
function part(x,k){if(!k)return{...x,full:true};const sec=x.sections[k-1];if(!sec)return null;const n=Object.values(sec.mix).reduce((a,b)=>a+b,0),times=Math.max(1,Math.ceil(10/n)),block=(x.blocks||[]).find(b=>b.secs.includes(k-1)),of=block?block.secs.reduce((a,i)=>a+Object.values(x.sections[i].mix).reduce((a,b)=>a+b,0),0):total(x);
return{id:`${x.id}.${k}`,group:x.group,name:x.name.map((t,i)=>`${t}: ${sec.name[i]}`),min:Math.max(5,Math.round((block?block.min:x.min)*n*times/of)),mark:x.mark,neg:block&&block.neg!==undefined?block.neg:x.neg,hard:x.hard,part:true,note:["The time is this subject's share of the paper's time.","समय पूरे पेपर के समय में से इस विषय का हिस्सा है।"],sections:[{name:sec.name,mix:Object.fromEntries(Object.entries(sec.mix).map(([s,c])=>[s,c*times]))}]};}
function exam(id){const x=[...EXAMS,...SCHOOL].find(x=>x.id===id);if(x)return x;const m=/^([a-z-]+)\.(\d{1,2})$/.exec(id),whole=m&&EXAMS.find(x=>x.id===m[1]);if(whole)return part(whole,Number(m[2]));const y=m&&SCHOOL.find(x=>x.id===m[1]);if(!y)return null;const s=Object.keys(y.sections[0].mix)[0],ch=Number(m[2]),l=school()[s].filter(q=>q.ch===ch),n=Math.min(20,l.length);if(!ch||n<MIN_CHAPTER)return null;
return{...y,id,ch,home:y.home+"."+ch,name:y.name.map(t=>`${t}: ${ch}. ${l[0].t}`),min:n,sections:[{name:[l[0].t,l[0].t],mix:{[s]:n}}]};}
/* How many numbered tests an exam has: a class test only as many as have no question in common. */
const tests=x=>x.home?Math.max(1,Math.min(TESTS,Math.floor(school()[Object.keys(x.sections[0].mix)[0]].filter(q=>!x.ch||q.ch===x.ch).length/total(x)))):x.part?Math.max(2,Math.min(TESTS,papers(x,TESTS))):TESTS;
const total=x=>x.sections.reduce((n,s)=>n+Object.values(s.mix).reduce((a,b)=>a+b,0),0);
/* How many papers have no bank question in common (at most 5). */
const uses=(x,k)=>x.sections.reduce((n,s)=>n+(s.mix[k]||0),0);/* questions of one subject in the whole paper */
function papers(x,most=MAX_PAPERS){const b=bank();let n=most;for(const k of new Set(x.sections.flatMap(s=>Object.keys(s.mix)))){const c=uses(x,k);if(b[k])n=Math.min(n,Math.floor(b[k].length/c));}return n;}
/* Paper no (1…): {exam, no, questions}, each question with sec = its section's number. ca: approved current affairs, newest first. */
/* no "new-<seed>": a paper made now. Its bank questions are the ones this device has not shown yet, else the ones shown longest ago (seen: ids, oldest first). more: the daily quiz questions, which grow every day. */
function build(id,no,ca,seen,more){const x=exam(id),b=x&&x.home?Object.fromEntries(Object.entries(school()).map(([k,l])=>[k,x.ch?l.filter(q=>q.ch===x.ch):l])):bank(),own=/^new-\w{1,30}$/.test(no);if(!x||!own&&!(no>=1&&no<=papers(x)))return null;const at=new Map((seen||[]).map((q,i)=>[q,i])),when=q=>at.has(q.id)?at.get(q.id):-1,fresh=list=>list.slice().sort((p,q)=>when(p)-when(q));const used=new Set(),questions=[],take=list=>list.forEach(q=>used.add(q.id));
const group=(l,s)=>{if(s!=="passage")return l;const at=[...new Set(l.map(about))];return l.sort((p,q)=>at.indexOf(about(p))-at.indexOf(about(q)));};/* questions on one passage stay together */
const order=s=>own?fresh(group(rand(`${id}-${no}-${s}`).shuffle([...b[s],...(more||[]).filter(q=>q.s===s)]),s)).filter(q=>!used.has(q.id)):group(rand(`${id}-${s}`).shuffle(b[s]),s);
const before={},texts={};/* a subject in two sections: the second goes on where the first stopped */
x.sections.forEach((sec,i)=>{const list=[];for(const [s,n] of Object.entries(sec.mix)){let part;const off=before[s]||0;before[s]=off+n;
if(KINDS[s])part=made(s,n,`${id.replace(".","_")}-${no}`+(off?`-s${i}`:""),x.hard,texts[s]=texts[s]||new Set());else if(s==="ca"){part=own?fresh([...(ca||[]),...order("gk")]).filter(q=>!used.has(q.id)).slice(0,n):(ca||[]).slice((no-1)*n,no*n);/* too little news yet: GK that none of this exam's papers uses, else any not in this paper */
if(!own&&part.length<n){const mix=x.sections.reduce((m,y)=>m+(y.mix.gk||0),0),g=order("gk"),rest=g.slice(papers(x)*mix),at=rest.length?(no-1)*n%rest.length:0,spare=[...rest.slice(at),...rest.slice(0,at),...g].filter((q,j,a)=>!used.has(q.id)&&a.indexOf(q)===j);part=part.concat(spare.slice(0,n-part.length));}}
else part=own?order(s).slice(0,n):order(s).slice((no-1)*uses(x,s)+off,(no-1)*uses(x,s)+off+n);
take(part);list.push(...part);}
const mixed=Object.keys(sec.mix).length>1?rand(`${id}-${no}-${i}`).shuffle(list):list;const block=(x.blocks||[]).find(y=>y.secs.includes(i));for(const q of mixed)questions.push(block&&block.neg!==undefined?{...q,sec:i,neg:block.neg}:{...q,sec:i});});
return{exam:x,no,questions};}
/* Mock Test 1…10 of an exam: the same for everyone during a week, all new on Monday. A test avoids the bank questions of the tests before it, and news or quiz questions added during the week wait for the next one. */
const TESTS=10;
const week=t=>{const d=new Date(t);return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5+3)/7);};
const monday=w=>new Date((w*7-3)*864e5).toISOString().slice(0,10);
function weekly(id,no,w,ca,more){const x=exam(id);if(!x||!Number.isInteger(no)||no<1||no>tests(x))return null;const from=monday(w),old=l=>(l||[]).filter(q=>!q.date||q.date<from);let seen=[],p=null;for(let i=1;i<=no;i++){p=build(id,`new-w${w}t${i}`,old(ca),seen,old(more));seen=seen.concat(p.questions.map(q=>q.id));}return{...p,no};}
root.SmartPapers={SCHOOL,school,tests,EXAMS,GROUPS,KINDS,TESTS,make,made,bank,find,exam,total,papers,build,week,monday,weekly};
if(typeof module==="object"&&module.exports)module.exports=root.SmartPapers;
})(typeof globalThis!=="undefined"?globalThis:this);
