/* Application forms box: shows how many days are left and removes forms whose last date has passed. Dates: data/forms.json. */
(function(){
"use strict";
const box=document.querySelector(".forms");if(!box)return;
const hi=document.documentElement.lang==="hi",now=new Date(),today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()),days=s=>Math.round((Date.parse(s+"T00:00:00Z")-today)/864e5);
for(const c of box.querySelectorAll("[data-last]")){const open=days(c.dataset.open),last=days(c.dataset.last),b=c.querySelector(".form-state");
 if(last<0){c.remove();continue;}
 if(open>0){b.textContent=hi?`${open} दिन बाद खुलेगा`:`Opens in ${open} day${open===1?"":"s"}`;b.classList.add("soon");}
 else{b.textContent=last===0?(hi?"आज आखिरी दिन":"Last day today"):hi?`${last} दिन बाकी`:`${last} day${last===1?"":"s"} left`;if(last<=7)b.classList.add("hurry");}}
const left=box.querySelectorAll("[data-last]").length,open=left-box.querySelectorAll(".soon").length,tile=document.querySelector('.dash a[href="#forms"]');
if(tile&&open){const s=document.createElement("small");s.className="badge";s.textContent=hi?`${open} खुले`:`${open} open`;tile.append(s);}
if(!left){if(box.id)box.querySelector(".form-list").textContent=hi?"अभी कोई खुला फॉर्म हमारी सूची में नहीं है।":"No open form is on our list right now.";else box.remove();}
})();
