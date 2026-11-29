/* Application and letter maker: ready Hindi and English formats, filled on the device, then copied or saved as an A4 PDF. */
(function(root){
"use strict";
const W=1240,H=1754,M=110,FONT='"Noto Sans Devanagari","Nirmala UI","Mangal","Noto Sans","Segoe UI",Arial,sans-serif';
/* id, English title, Hindi title, default recipient (en, hi), hint for the "details" field (en, hi), hint for the "reason" field (en, hi) */
const kinds=[
["school-leave","Leave application (school)","छुट्टी के लिए प्रार्थना पत्र (स्कूल)","The Principal","श्रीमान प्रधानाचार्य महोदय","Class and roll number","कक्षा और रोल नंबर","fever / a family function","बुखार / घर में शादी"],
["college-leave","Leave application (college)","छुट्टी के लिए प्रार्थना पत्र (कॉलेज)","The Principal","श्रीमान प्राचार्य महोदय","Course, year and roll number","कोर्स, वर्ष और रोल नंबर","illness / an urgent family matter","बीमारी / घर का ज़रूरी काम"],
["office-leave","Leave application (office)","छुट्टी के लिए आवेदन (ऑफिस)","The Manager","श्रीमान प्रबंधक महोदय","Designation and employee ID","पद और कर्मचारी आईडी","a family function / medical treatment","पारिवारिक कार्यक्रम / इलाज"],
["bank-address","Bank: change of address","बैंक: पता बदलने के लिए आवेदन","The Branch Manager","श्रीमान शाखा प्रबंधक महोदय","Account number","खाता संख्या","new address (write it in full)","नया पता (पूरा लिखें)"],
["bank-atm","Bank: block lost ATM card","बैंक: खोया ATM कार्ड बंद करने के लिए","The Branch Manager","श्रीमान शाखा प्रबंधक महोदय","Account number","खाता संख्या","when and where the card was lost","कार्ड कब और कहां खोया"],
["bank-statement","Bank: account statement","बैंक: खाता विवरण (स्टेटमेंट) के लिए","The Branch Manager","श्रीमान शाखा प्रबंधक महोदय","Account number","खाता संख्या","why you need it, e.g. a loan or visa","किस काम के लिए, जैसे लोन या वीज़ा"],
["bank-close","Bank: close account","बैंक: खाता बंद करने के लिए","The Branch Manager","श्रीमान शाखा प्रबंधक महोदय","Account number","खाता संख्या","why you want to close it","खाता बंद करने का कारण"],
["noc","No objection certificate (NOC) request","अनापत्ति प्रमाण पत्र (NOC) के लिए","The Manager","श्रीमान प्रबंधक महोदय","Designation and employee ID","पद और कर्मचारी आईडी","what the NOC is for, e.g. higher studies","NOC किस काम के लिए, जैसे आगे की पढ़ाई"],
["character","Character certificate request","चरित्र प्रमाण पत्र के लिए प्रार्थना पत्र","The Principal","श्रीमान प्रधानाचार्य महोदय","Class, year and roll number","कक्षा, वर्ष और रोल नंबर","what it is for, e.g. admission or a job","किस काम के लिए, जैसे दाखिला या नौकरी"],
["fee","Fee concession request","फीस माफी के लिए प्रार्थना पत्र","The Principal","श्रीमान प्रधानाचार्य महोदय","Class and roll number","कक्षा और रोल नंबर","family situation, e.g. father's low income","घर की स्थिति, जैसे पिताजी की कम आमदनी"],
["tc","Transfer certificate (TC) request","स्थानांतरण प्रमाण पत्र (TC) के लिए","The Principal","श्रीमान प्रधानाचार्य महोदय","Class and roll number","कक्षा और रोल नंबर","why, e.g. the family is moving to another city","कारण, जैसे परिवार दूसरे शहर जा रहा है"],
["electricity","Electricity complaint","बिजली की शिकायत","The Junior Engineer, Electricity Department","श्रीमान अवर अभियंता महोदय, विद्युत विभाग","Connection / account number","कनेक्शन / खाता संख्या","the problem, e.g. no supply for 3 days","समस्या, जैसे 3 दिन से बिजली नहीं"],
["water","Water supply complaint","पानी की सप्लाई की शिकायत","The Executive Officer, Jal Sansthan","श्रीमान अधिशासी अधिकारी महोदय, जल संस्थान","Connection number (if any)","कनेक्शन संख्या (अगर हो)","the problem, e.g. dirty water / no supply","समस्या, जैसे गंदा पानी / सप्लाई बंद"],
["police","Police complaint: lost item","पुलिस को सूचना: सामान खोने की","The Station House Officer","श्रीमान थाना प्रभारी महोदय","Mobile number","मोबाइल नंबर","what was lost, when and where (IMEI / ID numbers if any)","क्या खोया, कब और कहां (IMEI / कार्ड नंबर अगर हों)"]];
const blank=(v,en)=>String(v||"").trim()||"________";
function period(d,hi){const f=String(d.from||"").trim(),t=String(d.to||"").trim();if(f&&t)return hi?`${f} से ${t} तक`:`from ${f} to ${t}`;if(f)return hi?`दिनांक ${f} को`:`on ${f}`;return hi?"________ से ________ तक":"from ________ to ________";}
function build(id,lang,d){
  const k=kinds.find(x=>x[0]===id);if(!k)throw new Error("Choose a letter.");const hi=lang==="hi",f=d.gender==="f";
  const name=blank(d.name),det=String(d.details||"").trim(),org=blank(d.org),addr=String(d.orgAddress||"").trim(),reason=blank(d.reason),date=blank(d.date),place=String(d.place||"").trim(),phone=String(d.phone||"").trim(),own=String(d.address||"").trim();
  const to=String(d.recipient||"").trim()||(hi?k[4]:k[3]),p=period(d,hi),days=String(d.days||"").trim();
  let subject,body,close,school=["school-leave","college-leave","character","fee","tc"].includes(id);
  if(hi){
    const g=(m,w)=>f?w:m,hoon="हूं",sakunga=g("सकूंगा","सकूंगी"),chahta=g("चाहता","चाहती"),ka=g("का","की"),chhatra=g("का छात्र","की छात्रा"),padhta=g("पढ़ता","पढ़ती"),raha=g("रहा","रही");
    const me=`मैं ${name}${det?` (${det})`:""}`;
    const t={
      "school-leave":["छुट्टी के लिए प्रार्थना पत्र।",`सविनय निवेदन है कि मैं ${name}, आपके विद्यालय ${chhatra}${det?` (${det})`:""} ${hoon}। ${reason} के कारण मैं ${p} विद्यालय आने में असमर्थ ${hoon}।`,`अतः श्रीमान से निवेदन है कि मुझे ${days?days+" दिन का ":""}अवकाश प्रदान करने की कृपा करें।`],
      "college-leave":["अवकाश हेतु प्रार्थना पत्र।",`सविनय निवेदन है कि ${me} ${reason} के कारण ${p} कॉलेज आने में असमर्थ ${hoon}।`,`अतः आपसे निवेदन है कि मुझे ${days?days+" दिन का ":""}अवकाश देने की कृपा करें। छूटी हुई पढ़ाई मैं समय पर पूरी कर ${g("लूंगा","लूंगी")}।`],
      "office-leave":["अवकाश हेतु आवेदन।",`सविनय निवेदन है कि ${me} ${reason} के कारण ${p} कार्यालय आने में असमर्थ ${hoon}।`,`अतः आपसे निवेदन है कि मुझे ${days?days+" दिन का ":""}अवकाश स्वीकृत करने की कृपा करें। मेरी अनुपस्थिति में ज़रूरी काम मैंने सहकर्मी को सौंप दिया है।`],
      "bank-address":["खाते में पता बदलने हेतु आवेदन।",`सविनय निवेदन है कि मेरा आपकी शाखा में बचत खाता है${det?`, जिसकी खाता संख्या ${det} है`:""}। मेरा पता बदल गया है। मेरा नया पता है: ${reason}।`,`अतः आपसे निवेदन है कि मेरे खाते में नया पता दर्ज करने की कृपा करें। नए पते का प्रमाण (आधार / बिजली बिल) संलग्न है।`],
      "bank-atm":["खोया हुआ ATM कार्ड बंद करने हेतु आवेदन।",`सविनय निवेदन है कि मेरा आपकी शाखा में खाता है${det?`, जिसकी खाता संख्या ${det} है`:""}। मेरा ATM / डेबिट कार्ड खो गया है (${reason})।`,`अतः आपसे निवेदन है कि इस कार्ड को तुरंत बंद करने और मुझे नया कार्ड जारी करने की कृपा करें, ताकि कोई इसका गलत इस्तेमाल न कर सके।`],
      "bank-statement":["खाता विवरण (स्टेटमेंट) हेतु आवेदन।",`सविनय निवेदन है कि मेरा आपकी शाखा में खाता है${det?`, जिसकी खाता संख्या ${det} है`:""}। मुझे ${reason} के लिए ${p} का खाता विवरण चाहिए।`,`अतः आपसे निवेदन है कि मुझे मुहर और हस्ताक्षर सहित खाता विवरण देने की कृपा करें।`],
      "bank-close":["खाता बंद करने हेतु आवेदन।",`सविनय निवेदन है कि मेरा आपकी शाखा में खाता है${det?`, जिसकी खाता संख्या ${det} है`:""}। ${reason} के कारण मैं यह खाता बंद करना ${chahta} ${hoon}।`,`अतः आपसे निवेदन है कि मेरा खाता बंद करके बची हुई राशि मुझे देने की कृपा करें। चेक बुक और कार्ड इस आवेदन के साथ लौटा ${raha} ${hoon}।`],
      "noc":["अनापत्ति प्रमाण पत्र (NOC) हेतु आवेदन।",`सविनय निवेदन है कि ${me} आपकी संस्था में कार्यरत ${hoon}। मुझे ${reason} के लिए अनापत्ति प्रमाण पत्र की आवश्यकता है।`,`अतः आपसे निवेदन है कि मुझे अनापत्ति प्रमाण पत्र (NOC) जारी करने की कृपा करें।`],
      "character":["चरित्र प्रमाण पत्र हेतु प्रार्थना पत्र।",`सविनय निवेदन है कि ${me} आपके विद्यालय / कॉलेज ${chhatra} ${raha} ${hoon}। मुझे ${reason} के लिए चरित्र प्रमाण पत्र की आवश्यकता है।`,`अतः श्रीमान से निवेदन है कि मुझे चरित्र प्रमाण पत्र देने की कृपा करें।`],
      "fee":["फीस माफी हेतु प्रार्थना पत्र।",`सविनय निवेदन है कि ${me} आपके विद्यालय में ${padhta} ${hoon}। ${reason}, इसलिए मेरे परिवार के लिए पूरी फीस देना कठिन है।`,`अतः श्रीमान से निवेदन है कि मेरी फीस माफ / कम करने की कृपा करें। मैं मन लगाकर पढ़ाई ${g("करूंगा","करूंगी")}।`],
      "tc":["स्थानांतरण प्रमाण पत्र (TC) हेतु प्रार्थना पत्र।",`सविनय निवेदन है कि ${me} आपके विद्यालय में ${padhta} ${hoon}। ${reason}, इसलिए मैं आगे यहां पढ़ाई जारी नहीं रख ${sakunga}।`,`अतः श्रीमान से निवेदन है कि मुझे स्थानांतरण प्रमाण पत्र (TC) देने की कृपा करें। मेरी कोई फीस बाकी नहीं है।`],
      "electricity":["बिजली की समस्या के संबंध में शिकायत।",`सविनय निवेदन है कि मैं ${own||"________"} ${ka} निवासी ${hoon}${det?` (कनेक्शन संख्या ${det})`:""}। हमारे क्षेत्र में यह समस्या है: ${reason}। इससे लोगों को बहुत परेशानी हो रही है।`,`अतः आपसे निवेदन है कि जल्द से जल्द समस्या ठीक कराने की कृपा करें।`],
      "water":["पानी की सप्लाई के संबंध में शिकायत।",`सविनय निवेदन है कि मैं ${own||"________"} ${ka} निवासी ${hoon}${det?` (कनेक्शन संख्या ${det})`:""}। हमारे क्षेत्र में यह समस्या है: ${reason}।`,`अतः आपसे निवेदन है कि जल्द से जल्द पानी की सप्लाई ठीक कराने की कृपा करें।`],
      "police":["सामान खोने की सूचना।",`सविनय निवेदन है कि मैं ${name}, ${own||"________"} ${ka} निवासी ${hoon}। मेरा यह सामान खो गया है: ${reason}।`,`अतः आपसे निवेदन है कि मेरी सूचना दर्ज करने और इसकी प्रति देने की कृपा करें, ताकि इसका गलत इस्तेमाल होने पर मैं ज़िम्मेदार न रहूं।`]}[id];
    subject=t[0];body=[t[1],t[2]];
    close=[school?(f?"आपकी आज्ञाकारी शिष्या,":"आपका आज्ञाकारी शिष्य,"):(f?"भवदीया,":"भवदीय,"),name].concat(det&&school?[det]:[]).concat(own&&!["electricity","water","police"].includes(id)?[own]:[]).concat(phone?["मोबाइल: "+phone]:[]);
    return [`सेवा में,`,to+",",org+(addr?",":""),...(addr?[addr]:[]),``,`विषय: ${subject}`,``,`महोदय,`,...body.flatMap(b=>[b,""]),...close,``,`दिनांक: ${date}`].concat(place?[`स्थान: ${place}`]:[]).join("\n");
  }
  const me=`I, ${name}${det?` (${det})`:""},`;
  const t={
    "school-leave":["Application for leave",`Respectfully, ${me} a student of your school, am unable to attend school ${p} because of ${reason}.`,`Kindly grant me leave${days?` for ${days} days`:""}. I will complete the missed work.`],
    "college-leave":["Application for leave",`Respectfully, ${me} am unable to attend college ${p} because of ${reason}.`,`Kindly grant me leave${days?` for ${days} days`:""}. I will cover the missed classes on time.`],
    "office-leave":["Application for leave",`Respectfully, ${me} request leave ${p} because of ${reason}.`,`Kindly approve my leave${days?` for ${days} days`:""}. I have handed over my urgent work to a colleague.`],
    "bank-address":["Request to change address in my account",`Respectfully, I hold a savings account in your branch${det?`, account number ${det}`:""}. My address has changed. My new address is: ${reason}.`,`Kindly update the new address in my account. A copy of my address proof is attached.`],
    "bank-atm":["Request to block my lost ATM card",`Respectfully, I hold an account in your branch${det?`, account number ${det}`:""}. My ATM / debit card has been lost (${reason}).`,`Kindly block the card at once and issue a new card, so that it cannot be misused.`],
    "bank-statement":["Request for account statement",`Respectfully, I hold an account in your branch${det?`, account number ${det}`:""}. I need the account statement ${p} for ${reason}.`,`Kindly issue the statement with the bank's stamp and signature.`],
    "bank-close":["Request to close my account",`Respectfully, I hold an account in your branch${det?`, account number ${det}`:""}. I wish to close this account because ${reason}.`,`Kindly close the account and pay me the remaining balance. I am returning the cheque book and card with this letter.`],
    "noc":["Request for a no objection certificate (NOC)",`Respectfully, ${me} am working in your organisation. I need a no objection certificate for ${reason}.`,`Kindly issue the NOC at the earliest.`],
    "character":["Request for a character certificate",`Respectfully, ${me} am / was a student of your institution. I need a character certificate for ${reason}.`,`Kindly issue the character certificate.`],
    "fee":["Request for fee concession",`Respectfully, ${me} am a student of your school. ${reason}, so it is difficult for my family to pay the full fee.`,`Kindly grant me a full or partial fee concession. I will study sincerely.`],
    "tc":["Request for transfer certificate (TC)",`Respectfully, ${me} am a student of your school. ${reason}, so I cannot continue my studies here.`,`Kindly issue my transfer certificate. No fee is due from me.`],
    "electricity":["Complaint about electricity supply",`Respectfully, I am a resident of ${own||"________"}${det?` (connection number ${det})`:""}. We are facing this problem: ${reason}.`,`Kindly get the problem fixed as soon as possible.`],
    "water":["Complaint about water supply",`Respectfully, I am a resident of ${own||"________"}${det?` (connection number ${det})`:""}. We are facing this problem: ${reason}.`,`Kindly get the water supply fixed as soon as possible.`],
    "police":["Report of a lost item",`Respectfully, I, ${name}, resident of ${own||"________"}, have lost the following: ${reason}.`,`Kindly record my report and give me a copy, so that I am not held responsible if it is misused.`]}[id];
  subject=t[0];body=[t[1],t[2]];
  close=[school?"Yours obediently,":"Yours faithfully,",name].concat(det&&school?[det]:[]).concat(own&&!["electricity","water","police"].includes(id)?[own]:[]).concat(phone?["Mobile: "+phone]:[]);
  return [`To,`,to+",",org+(addr?",":""),...(addr?[addr]:[]),``,`Subject: ${subject}`,``,`Sir / Madam,`,...body.flatMap(b=>[b,""]),...close,``,`Date: ${date}`].concat(place?[`Place: ${place}`]:[]).join("\n");
}
function wrap(ctx,text,width){const out=[];for(const para of String(text).split("\n")){if(!para.trim()){out.push("");continue;}let line="";for(const word of para.split(/\s+/).filter(Boolean)){const test=line?line+" "+word:word;if(ctx.measureText(test).width<=width||!line)line=test;else{out.push(line);line=word;}}out.push(line);}return out;}
/* Draw the letter on one A4 page; shrinks the text a little when it is long. */
function render(canvas,text){canvas.width=W;canvas.height=H;const ctx=canvas.getContext("2d");for(let size=30;size>=20;size-=1){ctx.font=`${size}px ${FONT}`;const ls=wrap(ctx,text,W-2*M),lh=Math.round(size*1.55);if(M+ls.length*lh<=H-M||size===20){if(M+ls.length*lh>H-M/2)throw new Error("The letter is too long for one A4 page. Shorten it.");ctx.fillStyle="#fff";ctx.fillRect(0,0,W,H);ctx.fillStyle="#111827";ctx.textBaseline="alphabetic";ls.forEach((l,i)=>ctx.fillText(l,M,M+size+i*lh));return {size};}}}
root.SmartLetters={kinds,build,render,W,H};
})(typeof globalThis!=="undefined"?globalThis:this);
