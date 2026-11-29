/* Land area converter (bigha, biswa, katha, gaj, acre…). Bigha differs by state, so each state has its own value.
   Values are the common figures used in revenue and bank references; local values can differ by district. Runs on the device. */
(function(root){
"use strict";
/* [id, English name, Hindi name, square feet in 1 bigha, [small unit, Hindi, per bigha], [smaller unit, Hindi, per small unit]] */
const states=[
["up","Uttar Pradesh","उत्तर प्रदेश",27000,["Biswa","बिस्वा",20],["Biswansi","बिस्वांसी",20]],
["bihar","Bihar","बिहार",27220,["Katha","कट्ठा",20],["Dhur","धुर",20]],
["jharkhand","Jharkhand","झारखंड",27211,["Katha","कट्ठा",20],["Dhur","धुर",20]],
["rajasthan-pucca","Rajasthan (pucca bigha)","राजस्थान (पक्का बीघा)",27225,["Biswa","बिस्वा",20],["Biswansi","बिस्वांसी",20]],
["rajasthan-kachha","Rajasthan (kachha bigha)","राजस्थान (कच्चा बीघा)",17424,["Biswa","बिस्वा",20],["Biswansi","बिस्वांसी",20]],
["haryana","Haryana","हरियाणा",27225,["Biswa","बिस्वा",20],["Biswansi","बिस्वांसी",20]],
["mp","Madhya Pradesh","मध्य प्रदेश",12000,["Biswa","बिस्वा",20],["Biswansi","बिस्वांसी",20]],
["punjab","Punjab","पंजाब",9070,["Biswa","बिस्वा",20],["Biswansi","बिस्वांसी",20]],
["hp","Himachal Pradesh","हिमाचल प्रदेश",8712,["Biswa","बिस्वा",20],["Biswansi","बिस्वांसी",20]],
["uttarakhand","Uttarakhand","उत्तराखंड",6804,["Biswa","बिस्वा",20],["Biswansi","बिस्वांसी",20]],
["gujarat","Gujarat","गुजरात",17424,["Biswa","बिस्वा",20],["Biswansi","बिस्वांसी",20]],
["wb","West Bengal","पश्चिम बंगाल",14400,["Katha","कट्ठा",20],["Chhatak","छटांक",16]],
["assam","Assam","असम",14400,["Katha","कट्ठा",5],["Lessa","लेचा",20]]];
/* Units that are the same everywhere, in square feet. */
const fixed=[["sqft","Square feet","वर्ग फुट",1],["sqm","Square metre","वर्ग मीटर",10.7639104],["gaj","Square yard (gaj)","वर्ग गज",9],["marla","Marla","मरला",272.25],["kanal","Kanal","कनाल",5445],["cent","Cent","सेंट",435.6],["guntha","Guntha","गुंठा",1089],["acre","Acre","एकड़",43560],["hectare","Hectare","हेक्टेयर",107639.104]];
function state(id,custom){const s=states.find(x=>x[0]===id);if(id==="custom"){const b=Number(custom);if(!(b>0&&b<1e7))throw new Error("Enter your local bigha in square feet.");return ["custom","My local bigha","मेरा स्थानीय बीघा",b,["Biswa","बिस्वा",20],["Biswansi","बिस्वांसी",20]];}if(!s)throw new Error("Choose a state.");return s;}
/* All units for one state: [id, English, Hindi, square feet in one unit] */
function units(id,custom){const s=state(id,custom),b=s[3],sub=b/s[4][2],subsub=sub/s[5][2];return [["bigha","Bigha","बीघा",b],["sub",s[4][0],s[4][1],sub],["subsub",s[5][0],s[5][1],subsub]].concat(fixed);}
function convert(value,from,id,custom){const v=Number(value);if(!(v>0&&v<1e9))throw new Error("Enter an area greater than 0.");const u=units(id,custom),f=u.find(x=>x[0]===from);if(!f)throw new Error("Choose a unit.");const sq=v*f[3];return u.map(x=>({id:x[0],en:x[1],hi:x[2],value:sq/x[3]}));}
/* Bigha + small + smaller units, e.g. 1 bigha 4 biswa 10 biswansi, from square feet. */
function split(sqft,id,custom){const u=units(id,custom);let rest=sqft;const out=[];for(const x of u.slice(0,3)){const n=x===u[2]?Math.round(rest/x[3]*100)/100:Math.floor(rest/x[3]+1e-9);out.push([x[1],x[2],n]);rest-=Math.floor(n)*x[3];}return out;}
function fmt(n){if(!isFinite(n))return "—";const a=Math.abs(n);const d=a>=1000?2:a>=1?4:a>=0.001?6:8;return Number(n.toFixed(d)).toLocaleString("en-IN",{maximumFractionDigits:d});}
root.SmartLand={states,fixed,units,convert,split,fmt};
})(typeof globalThis!=="undefined"?globalThis:this);
