/* Marriage biodata maker: draws one A4 page (150 dpi) on a canvas, in Hindi or English, in one of four designs. Runs on the device. */
(function(root){
"use strict";
const W=1240,H=1754,FONT='"Noto Sans Devanagari","Nirmala UI","Mangal","Noto Sans","Segoe UI",Arial,sans-serif';
const themes={
maroon:{bg:"#fff8ec",frame:"#7a1f2b",accent:"#b8860b",head:"#7a1f2b",label:"#5b3a29",text:"#1f1a17",band:"#f6e7cf"},
blue:{bg:"#f5f8ff",frame:"#1e3a8a",accent:"#c9a227",head:"#1e3a8a",label:"#334155",text:"#0f172a",band:"#e3ebfb"},
green:{bg:"#f4fbf4",frame:"#166534",accent:"#ca8a04",head:"#166534",label:"#3f4f3f",text:"#132013",band:"#dff1df"},
simple:{bg:"#ffffff",frame:"#374151",accent:"#9ca3af",head:"#111827",label:"#4b5563",text:"#111827",band:"#f3f4f6"}};
const labels={
en:{title:"BIODATA",personal:"Personal details",familySec:"Family details",contact:"Contact details",about:"About me",name:"Name",dob:"Date of birth",tob:"Time of birth",pob:"Place of birth",height:"Height",complexion:"Complexion",religion:"Religion / Caste",gotra:"Gotra",rashi:"Rashi / Nakshatra",manglik:"Manglik",education:"Education",occupation:"Occupation",income:"Income",father:"Father's name",fatherJob:"Father's occupation",mother:"Mother's name",motherJob:"Mother's occupation",siblings:"Brothers / Sisters",family:"Family type",native:"Native place",address:"Address",phone:"Mobile",email:"Email"},
hi:{title:"बायोडाटा",personal:"व्यक्तिगत विवरण",familySec:"पारिवारिक विवरण",contact:"संपर्क",about:"मेरे बारे में",name:"नाम",dob:"जन्म तिथि",tob:"जन्म समय",pob:"जन्म स्थान",height:"कद",complexion:"रंग",religion:"धर्म / जाति",gotra:"गोत्र",rashi:"राशि / नक्षत्र",manglik:"मांगलिक",education:"शिक्षा",occupation:"व्यवसाय / नौकरी",income:"आय",father:"पिता का नाम",fatherJob:"पिता का व्यवसाय",mother:"माता का नाम",motherJob:"माता का व्यवसाय",siblings:"भाई / बहन",family:"परिवार",native:"मूल निवास",address:"पता",phone:"मोबाइल",email:"ईमेल"}};
const sections=[["personal",["name","dob","tob","pob","height","complexion","religion","gotra","rashi","manglik","education","occupation","income"]],["familySec",["father","fatherJob","mother","motherJob","siblings","family","native"]],["contact",["address","phone","email"]]];
function wrap(ctx,text,width){const out=[];for(const para of String(text).split(/\n/)){let line="";for(const word of para.split(/\s+/).filter(Boolean)){const test=line?line+" "+word:word;if(ctx.measureText(test).width<=width||!line){line=test;while(ctx.measureText(line).width>width&&line.length>1){let cut=line.length-1;while(cut>1&&ctx.measureText(line.slice(0,cut)).width>width)cut--;out.push(line.slice(0,cut));line=line.slice(cut);}}else{out.push(line);line=word;}}if(line)out.push(line);}return out;}
function ornament(ctx,x,y,r,c){ctx.save();ctx.translate(x,y);ctx.fillStyle=c;for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);ctx.beginPath();ctx.ellipse(0,-r*.55,r*.18,r*.45,0,0,Math.PI*2);ctx.fill();}ctx.beginPath();ctx.arc(0,0,r*.22,0,Math.PI*2);ctx.fill();ctx.restore();}
function layout(ctx,d,photo,scale,paint){
  const t=themes[d.theme]||themes.maroon,L=labels[d.lang==="hi"?"hi":"en"],s=n=>Math.round(n*scale),M=110;
  const font=(n,b)=>{ctx.font=`${b?"700 ":""}${s(n)}px ${FONT}`;},txt=(v,x,y,c,a="left")=>{if(!paint)return;ctx.fillStyle=c;ctx.textAlign=a;ctx.fillText(v,x,y);};
  if(paint){ctx.fillStyle=t.bg;ctx.fillRect(0,0,W,H);ctx.strokeStyle=t.frame;ctx.lineWidth=14;ctx.strokeRect(34,34,W-68,H-68);ctx.strokeStyle=t.accent;ctx.lineWidth=3;ctx.strokeRect(58,58,W-116,H-116);if(d.theme!=="simple")for(const [x,y] of [[58,58],[W-58,58],[58,H-58],[W-58,H-58]])ornament(ctx,x,y,34,t.accent);}
  let y=s(130);
  if(d.top){font(30,true);txt(d.top,W/2,y,t.accent,"center");y+=s(56);}
  font(52,true);txt(d.title||L.title,W/2,y+s(20),t.head,"center");y+=s(48);
  if(paint){ctx.strokeStyle=t.accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W/2-s(190),y);ctx.lineTo(W/2+s(190),y);ctx.stroke();if(d.theme!=="simple")ornament(ctx,W/2,y,s(16),t.accent);}
  y+=s(40);
  const photoW=photo?s(300):0,photoH=photo?s(380):0,labelW=s(300);let photoBottom=0;
  for(const [sec,keys] of sections){
    const rows=keys.map(k=>[L[k],String(d[k]||"").trim()]).filter(r=>r[1]);if(!rows.length)continue;
    if(paint){ctx.fillStyle=t.band;ctx.fillRect(M,y,W-2*M,s(54));ctx.fillStyle=t.frame;ctx.fillRect(M,y,s(8),s(54));}
    font(30,true);txt(L[sec],M+s(26),y+s(38),t.head);y+=s(54)+s(22);
    if(sec==="personal"&&photo){if(paint){const px=W-M-photoW,py=y;ctx.drawImage(photo,px,py,photoW,photoH);ctx.strokeStyle=t.frame;ctx.lineWidth=4;ctx.strokeRect(px,py,photoW,photoH);}photoBottom=y+photoH+s(20);}
    for(const [k,v] of rows){
      const right=(sec==="personal"&&photo&&y<photoBottom)?W-M-photoW-s(30):W-M;
      font(25,true);const lab=wrap(ctx,k,labelW-s(40));font(25);const val=wrap(ctx,v,right-(M+s(26)+labelW));
      font(25,true);lab.forEach((l,i)=>txt(l,M+s(26),y+s(28)+i*s(36),t.label));txt(":",M+s(26)+labelW-s(24),y+s(28),t.label);
      font(25);val.forEach((l,i)=>txt(l,M+s(26)+labelW,y+s(28)+i*s(36),t.text));y+=Math.max(lab.length,val.length)*s(36)+s(12);
    }
    if(photoBottom>y)y=photoBottom;y+=s(16);
  }
  if(String(d.about||"").trim()){if(paint){ctx.fillStyle=t.band;ctx.fillRect(M,y,W-2*M,s(54));ctx.fillStyle=t.frame;ctx.fillRect(M,y,s(8),s(54));}font(30,true);txt(L.about,M+s(26),y+s(38),t.head);y+=s(76);font(25);for(const l of wrap(ctx,d.about,W-2*M-s(52))){txt(l,M+s(26),y+s(28),t.text);y+=s(36);}}
  return y;
}
/* Fit everything on one A4 page: shrink text step by step, then fail if it is still too long. */
function render(canvas,d,photo){canvas.width=W;canvas.height=H;const ctx=canvas.getContext("2d");ctx.textBaseline="alphabetic";for(let scale=1;scale>=0.64;scale-=0.06){if(layout(ctx,d,photo,scale,false)<=H-110){layout(ctx,d,photo,scale,true);return {scale:Math.round(scale*100)/100};}}throw new Error("Too much text for one A4 page. Shorten the details.");}
root.SmartBiodata={render,labels,themes,W,H};
})(typeof globalThis!=="undefined"?globalThis:this);
