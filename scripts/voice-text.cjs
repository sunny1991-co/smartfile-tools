/* The words for the recorded voice of a deepened chapter: voice-text.cjs OLD.txt chapter…  > NEW.txt
   Lines recorded before keep their spoken words (OLD, data/voice format); the added lines are written out in words: numbers, signs, letters. */
const fs=require("node:fs"),{LESSONS,spoken}=require("../site/assets/lessons.js"),all=[...LESSONS,...require("./chapters.cjs").read()];
const src=fs.readFileSync(require.resolve("../site/assets/lessons.js"),"utf8"),W=src.match(/const WORDS="([^"]+)"/)[1].split(" ");
const int=n=>{if(n===100)return "सौ";if(n<100)return W[n];if(n<1000||(n>1099&&n<2000))return W[Math.floor(n/100)]+" सौ"+(n%100?" "+W[n%100]:"");if(n<1e5)return int(Math.floor(n/1000))+" हज़ार"+(n%1000?" "+int(n%1000):"");return int(Math.floor(n/1e5))+" लाख"+(n%1e5?" "+int(n%1e5):"");};
const num=s=>{const [a,b]=s.split(".");return int(Number(a))+(b?" दशमलव "+[...b].map(d=>W[d]).join(" "):"");};
function words(t){return t.replace(/\[[^|\]]*\|([^\]]*)\]/g,"$1").replace(/53_ में/g,"53 के आगे खाली जगह है, उसमें").replace(/3\(4\)/g,"3, और कोष्ठक में 4,")
 .replace(/ल\.स\./g,"लघुत्तम").replace(/म\.स\./g,"महत्तम").replace(/₹([\d.]+)(?=\s*(रुपये)?)/g,(m,n,r)=>r?n:n+" रुपये").replace(/([\d.]+)%/g,"$1 प्रतिशत")
 .replace(/(\d+) (\d+)\/(\d+)/g,"$1 सही $2 बटा $3").replace(/(\d+)\/(\d+)/g,"$1 बटा $2").replace(/(\d+):(\d+)/g,"$1 अनुपात $2")
 .replace(/\(([^)]*)\)/g,"कोष्ठक में $1,").replace(/ × /g," गुणा ").replace(/ ÷ /g," भाग ").replace(/ \+ /g," जमा ").replace(/ [−-] /g," घटा ").replace(/ = /g,", बराबर ")
 .replace(/(\d)-(\d)/g,"$1 और $2").replace(/\d+(\.\d+)?/g,num).replace(/\bA\b/g,"ए").replace(/\bB\b/g,"बी").replace(/\bC\b/g,"सी").replace(/\bx\b/g,"एक्स").replace(/,(\s*,)+/g,",").replace(/\s+([।?!,])/g,"$1").replace(/,([।?!])/g,"$1").replace(/\s+/g," ").trim();}
const old={};let n="";for(const l of fs.readFileSync(process.argv[2],"utf8").trim().split("\n")){if(l[0]==="@")old[n=l.slice(1).trim()]=[];else if(l.trim())old[n].push(l.split(" / ").map(s=>s.trim()));}
let names=process.argv.slice(3);if(!names.length)names=Object.keys(old);
for(const id of names){const l=all.find(l=>l.id===id);console.log("@"+id);l.parts.forEach((p,i)=>{const was=(old[id]||[])[i]||[],out=[...was,...p.lines.slice(was.length).map(words)];if(out.length!==p.lines.length)throw Error(id+" "+i);for(const s of out.slice(was.length))if(/[^\u0900-\u097F\s,.?!'"…-]/.test(s))console.error("left over:",id,i+1,s);console.log(out.join(" / "));});}
