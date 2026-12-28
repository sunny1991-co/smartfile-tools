/* Hindi voice typing with the browser's own speech recognition (Chrome / Edge). Exam Pathshala sends nothing itself;
   the browser's speech service turns the voice into text (in Chrome that service is run by Google). */
(function(root){
"use strict";
const Rec=root.SpeechRecognition||root.webkitSpeechRecognition;
let rec=null,want=false;
/* Spoken punctuation, so people can say "पूर्ण विराम" or "comma". */
const marks=[[/\s*(पूर्ण विराम|फुल स्टॉप|full stop)\s*/gi,"। "],[/\s*(अल्पविराम|कॉमा|comma)\s*/gi,", "],[/\s*(प्रश्नवाचक चिह्न|प्रश्न चिन्ह|question mark)\s*/gi,"? "],[/\s*(नई लाइन|नई पंक्ति|new line)\s*/gi,"\n"]];
function tidy(t){let s=String(t||"");for(const [re,to] of marks)s=s.replace(re,to);return s;}
function start(lang,onFinal,onInterim,onState){
  if(!Rec)throw new Error("unsupported");stop();want=true;rec=new Rec();rec.lang=lang||"hi-IN";rec.continuous=true;rec.interimResults=true;
  rec.onresult=e=>{let interim="";for(let i=e.resultIndex;i<e.results.length;i++){const r=e.results[i];if(r.isFinal)onFinal(tidy(r[0].transcript));else interim+=r[0].transcript;}onInterim(tidy(interim));};
  rec.onerror=e=>{if(e.error==="not-allowed"||e.error==="service-not-allowed"||e.error==="audio-capture"){want=false;}onState("error",e.error);};
  /* Chrome stops after a pause: start again while the person still wants to type. */
  rec.onend=()=>{if(want){try{rec.start();return;}catch(x){/* already starting */}}onState("stopped");};
  rec.start();onState("listening");
}
function stop(){want=false;if(rec){try{rec.stop();}catch(x){/* not running */}}}
root.SmartVoice={supported:()=>!!Rec,start,stop,tidy};
})(typeof globalThis!=="undefined"?globalThis:this);
