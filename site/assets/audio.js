/* Video / audio to MP3: the browser decodes the sound track, then LAME (lamejs) encodes MP3. Runs on the device. */
(function(root){
"use strict";
const RATE=44100;
/* "1:05", "01:02:03" or "65" → seconds; empty → null */
function seconds(t){const s=String(t||"").trim();if(!s)return null;if(!/^\d+(?::\d{1,2}){0,2}(?:\.\d+)?$/.test(s))throw new Error("time");return s.split(":").reduce((a,x)=>a*60+Number(x),0);}
async function decode(file){const buf=await file.arrayBuffer();const Ctx=root.OfflineAudioContext||root.webkitOfflineAudioContext;if(!Ctx)throw new Error("unsupported");const ctx=new Ctx(2,RATE,RATE);try{return await ctx.decodeAudioData(buf);}catch(e){throw new Error("decode");}}
const clamp16=x=>x<=-1?-32768:x>=1?32767:Math.round(x*32767);
/* Encode samples [from,to) of an AudioBuffer to MP3 blob. mode: "stereo" or "mono". */
async function encode(audio,{kbps=128,mode="stereo",start=0,end=null,onProgress,breathe}={}){
  const L=root.lamejs;if(!L||!L.Mp3Encoder)throw new Error("encoder");
  const ch=mode==="mono"||audio.numberOfChannels<2?1:2,rate=audio.sampleRate;
  const a=Math.max(0,Math.floor(start*rate)),b=Math.min(audio.length,end==null?audio.length:Math.floor(end*rate));if(b-a<rate*0.2)throw new Error("short");
  const left=audio.getChannelData(0),right=audio.numberOfChannels>1?audio.getChannelData(1):left;
  const enc=new L.Mp3Encoder(ch,rate,kbps),parts=[],block=1152*20,l=new Int16Array(block),r=new Int16Array(block);let last=Date.now();
  for(let i=a;i<b;i+=block){const n=Math.min(block,b-i);
    if(ch===1){for(let j=0;j<n;j++)l[j]=clamp16((left[i+j]+right[i+j])/2);const out=enc.encodeBuffer(l.subarray(0,n));if(out.length)parts.push(out);}
    else{for(let j=0;j<n;j++){l[j]=clamp16(left[i+j]);r[j]=clamp16(right[i+j]);}const out=enc.encodeBuffer(l.subarray(0,n),r.subarray(0,n));if(out.length)parts.push(out);}
    if(Date.now()-last>250){last=Date.now();onProgress&&onProgress((i-a)/(b-a));if(breathe)await breathe();}}
  const tail=enc.flush();if(tail.length)parts.push(tail);
  return {blob:new Blob(parts,{type:"audio/mpeg"}),duration:(b-a)/rate,channels:ch};
}
function clock(s){s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0");}
root.SmartAudio={decode,encode,seconds,clock};
})(typeof globalThis!=="undefined"?globalThis:this);
