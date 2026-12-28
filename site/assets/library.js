(()=>{"use strict";
const box=document.querySelector(".tool-search"),input=document.getElementById("tool-search"),clear=document.getElementById("clear-search"),status=document.getElementById("search-status");
if(!box||!input||!clear||!status)return;
const hi=document.documentElement.lang==="hi",groups=[...document.querySelectorAll(".tool-group")],cards=[...document.querySelectorAll(".tile")],home=document.querySelector(".folders");
const normalize=s=>s.normalize("NFKC").toLowerCase().replace(/[०-९]/g,d=>String("०१२३४५६७८९".indexOf(d))).replace(/[-_]+/g," ").trim();
const index=cards.map(card=>[card,normalize(card.dataset.search||card.textContent)]);
let searching=false;
/* Folders: one open at a time; a link such as /#group-pdf opens its folder. */
for(const g of groups)g.addEventListener("toggle",()=>{if(g.open&&!searching)for(const o of groups)if(o!==g)o.open=false;});
const jump=()=>{const g=groups.find(x=>"#"+x.id===location.hash);if(g){g.open=true;g.scrollIntoView({block:"start"});}};addEventListener("hashchange",jump);
function filter(){const terms=normalize(input.value).split(/\s+/).filter(Boolean);let count=0;for(const [card,haystack] of index){const show=terms.every(t=>haystack.includes(t));card.hidden=!show;if(show)count++;}for(const group of groups){group.hidden=![...group.querySelectorAll(".tile")].some(card=>!card.hidden);if(!!terms.length!==searching)group.open=!!terms.length;}searching=!!terms.length;if(home)home.classList.toggle("searching",searching);clear.hidden=!terms.length;status.textContent=terms.length?(count?(hi?count+" टूल मिले":count+" tools found"):(hi?"कोई टूल नहीं मिला। दूसरा शब्द आजमाएं।":"No tools found. Try another word.")):"";}
input.addEventListener("input",filter);clear.addEventListener("click",()=>{input.value="";filter();input.focus();});input.addEventListener("keydown",e=>{if(e.key==="Escape"){input.value="";filter();}});box.hidden=false;filter();jump();
})();