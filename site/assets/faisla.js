/* Court Faisla Khoj: Supreme Court and High Court judgment search in the browser.
   Search code from the owner's Court Judgments app; data: Dattam Labs open datasets (CC-BY-4.0). */
globalThis.Faisla=(()=>{
"use strict";
// Hindi (Devanagari) search support: the judgment data is in English letters,
// so Hindi words are (1) looked up in a small legal-word dictionary, or
// (2) transliterated to English letters and matched by sound ("राम लाल" -> RAM LAL).

const HINDI = (() => {
  const V = { "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au" };
  const M = { "ा": "aa", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o" };
  const C = {
    "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
    "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
    "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh",
    "ष": "sh", "स": "s", "ह": "h", "क़": "q", "ख़": "kh", "ग़": "g", "ज़": "z", "ड़": "d", "ढ़": "rh", "फ़": "f", "ळ": "l",
  };
  const NUK = "़", VIRAMA = "्", ANUSVARA = "ं", CHANDRA = "ँ", VISARGA = "ः";
  const DIGITS = { "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9" };

  function translit(word) {
    let out = "", i = 0;
    const ch = [...word.normalize("NFC")];
    while (i < ch.length) {
      let c = ch[i];
      if (DIGITS[c]) { out += DIGITS[c]; i++; continue; }
      if (V[c]) { out += V[c]; i++; continue; }
      if (ch[i + 1] === NUK && C[c + NUK]) { c = c + NUK; i++; }
      if (C[c]) {
        out += C[c];
        const nx = ch[i + 1];
        if (nx === VIRAMA) { i += 2; continue; }
        if (M[nx]) { out += M[nx]; i += 2; continue; }
        out += "a"; i++; continue;
      }
      if (c === ANUSVARA || c === CHANDRA) { out += "n"; i++; continue; }
      if (c === VISARGA) { out += "h"; i++; continue; }
      out += c; i++;
    }
    // final inherent 'a' is usually silent in Hindi names: "राम" -> "ram"
    if (out.length > 2 && /[^aeiou]a$/.test(out) && !/aa$/.test(out)) out = out.slice(0, -1);
    return out;
  }

  // Sound key so spelling differences still match (Sharma/Sarma, Yadav/Jadav no; Prasad/Parsad yes).
  function skel(w) {
    return w.toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .replace(/(.)\1+/g, "$1")
      .replace(/ph/g, "f").replace(/sh/g, "s").replace(/w/g, "v").replace(/z/g, "j")
      .replace(/kh/g, "k").replace(/gh/g, "g").replace(/chh?/g, "c").replace(/th/g, "t").replace(/dh/g, "d")
      .replace(/bh/g, "b").replace(/q/g, "k").replace(/ck/g, "k")
      .replace(/ng/g, "n").replace(/(?!^)h/g, "")   // सिंह / SINGH both -> "sn"
      .replace(/(?!^)[aeiouy]/g, "");
  }

  // Common legal words: Hindi -> English words used in judgments (any one may match).
  const DICT = {
    "जमानत": ["bail"], "अग्रिम": ["anticipatory"], "तलाक": ["divorce", "dissolution"], "विवाह": ["marriage"],
    "शादी": ["marriage"], "दहेज": ["dowry", "498a"], "हत्या": ["murder", "302"], "बलात्कार": ["rape", "376"],
    "चोरी": ["theft", "379"], "धोखाधड़ी": ["cheating", "420", "fraud"], "धोखा": ["cheating", "420", "fraud"],
    "अपहरण": ["kidnapping", "abduction"], "मारपीट": ["assault", "hurt", "323"], "भ्रष्टाचार": ["corruption"],
    "संपत्ति": ["property"], "सम्पत्ति": ["property"], "जमीन": ["land"], "भूमि": ["land"], "मकान": ["house", "premises"],
    "किराया": ["rent", "tenant", "tenancy"], "किरायेदार": ["tenant"], "बेदखली": ["eviction"], "वसीयत": ["will", "testament"],
    "बंटवारा": ["partition"], "उत्तराधिकार": ["succession", "inheritance"], "गुजारा": ["maintenance", "125"], "भत्ता": ["maintenance", "allowance"],
    "नौकरी": ["service", "employment", "appointment"], "सेवा": ["service"], "नियुक्ति": ["appointment"], "बर्खास्त": ["dismissal", "termination"],
    "पेंशन": ["pension"], "वेतन": ["salary", "pay"], "पदोन्नति": ["promotion"], "तबादला": ["transfer"], "स्थानांतरण": ["transfer"],
    "आरक्षण": ["reservation"], "मुआवजा": ["compensation"], "मुआवज़ा": ["compensation"], "दुर्घटना": ["accident", "mact"],
    "बीमा": ["insurance"], "चेक": ["cheque", "138", "negotiable"], "बैंक": ["bank"], "कर": ["tax"], "टैक्स": ["tax"],
    "जीएसटी": ["gst"], "आयकर": ["income tax"], "उपभोक्ता": ["consumer"], "बच्चा": ["child", "custody"], "अभिरक्षा": ["custody"],
    "हिरासत": ["custody"], "पुलिस": ["police"], "एफआईआर": ["fir"], "रद्द": ["quash", "quashing", "cancel"],
    "याचिका": ["petition"], "अपील": ["appeal"], "रिट": ["writ"], "जनहित": ["pil", "public interest"], "चुनाव": ["election"],
    "शिक्षा": ["education"], "परीक्षा": ["examination"], "विश्वविद्यालय": ["university"], "स्कूल": ["school"],
    "पर्यावरण": ["environment"], "वन": ["forest"], "खनन": ["mining"], "नशा": ["ndps", "narcotic"], "शराब": ["excise", "liquor"],
    "एससी": ["sc/st", "atrocities"], "अत्याचार": ["atrocities"], "घरेलू": ["domestic"], "हिंसा": ["violence"],
    "सरकार": ["state", "government", "union"], "राज्य": ["state"], "भारत": ["india", "union"], "संघ": ["union"],
    "बनाम": ["vs", "versus"], "न्यायाधीश": ["justice", "judge"], "आदेश": ["order"], "निर्णय": ["judgment"],
  };

  const isDeva = s => /[ऀ-ॿ]/.test(s);

  // Build matcher pieces for a query: each word -> {any:[english words]} or {sk: sound key}
  function words(q) {
    return q.split(/\s+/).filter(Boolean).map(w => {
      if (!isDeva(w)) return { plain: w.toLowerCase() };
      if (DICT[w]) return { any: DICT[w], label: w };
      const t = translit(w);
      return { sk: skel(t), latin: t, label: w };
    });
  }

  return { isDeva, translit, skel, words };
})();

// 📚 Vishay (subject) from the case type in the title + judgment words. A judgment can have more than one.

const SUBJECTS = [
  ["bail", "🔓 Zamanat (Bail)", /\bbail\b|anticipatory|zamanat|\b438\b|\b439\b|\b480\b|\b482 bnss|\b483\b/i],
  ["ndps", "💊 NDPS / nasha", /\bndps\b|narcotic|psychotropic/i],
  ["criminal", "⚖️ Criminal (appeal, revision, quashing)", /\bcrl\b|crl\.|criminal|\bcr\.?a\b|cr\.?rev|\b482\b|\b528\b|quash|\bipc\b|\bbns\b|murder|\b302\b|\b376\b|\b420\b|\b498/i],
  ["family", "👨‍👩‍👧 Pariwar / shaadi / gujara", /mat\.|matrimonial|divorce|family|maintenance|\b125\b|guardian|custody|hindu marriage|\bhma\b|domestic violence|dowry/i],
  ["property", "🏠 Zameen / property / civil", /\brfa\b|\brsa\b|\bfa\b|\bsa\b|second appeal|first appeal|regular (first|second)|civil revision|c\.r\.p|civil suit|\bcs\(os\)|\bo\.?s\.? no|cm\(m\)|civil misc|property|partition|eviction|\brent\b|tenant|possession|injunction|specific performance|land acquisition|mutation|revenue/i],
  ["service", "👷 Naukri / service / pension", /service matter|service law|service bench|writ ?- ?a\b|w\.p\.?\s*\(s\)|wp\(s\)|pension|appointment|promotion|dismissal from service|seniority|recruitment|regulari[sz]|disciplinary|constable|employee|employment|termination|retire|salary|pay scale|cadre|deputation|central administrative tribunal|\bcat\b|\bbsf\b|\bcrpf\b|\bcisf\b|\bitbp\b|armed forces/i],
  ["accident", "🚗 Accident / MACT", /\bmact\b|motor accident|m\.a\.c|motor vehicle|\bfao\b.*(compensation|accident)|claim tribunal/i],
  ["tax", "💰 Tax (income tax, GST)", /\bita\b|income ?tax|\bgst\b|\bvat\b|customs|excise|sales tax|service tax|\btax\b/i],
  ["company", "🏢 Company / commercial / arbitration", /comm\b|commercial|\barb\b|arb\.|arbitration|company|co\.? ?app|insolvency|\bibc\b|\bipd\b|trade ?mark|patent|copyright|cheque|\b138\b|negotiable/i],
  ["contempt", "🧾 Contempt (avmanana)", /\bcont\b|cont\.|contempt/i],
  ["labour", "🏭 Labour / industrial", /labour|labor|industrial|workm[ae]n|\bid act\b|\bepf\b|\besi\b/i],
  ["consumer", "🛒 Consumer", /consumer/i],
  ["election", "🗳️ Chunav (election)", /election|el\.? ?pet/i],
  ["education", "🎓 Shiksha / exam", /education|university|college|school|examination|\bneet\b|admission|students?\b/i],
  ["writ", "📜 Writ / sarkar ke khilaaf", /w\.p\.?|\bwp\b|writ|\bpil\b|public interest|\bl\.?p\.?a\b|letters patent/i],
];

function subjectsOf(it) {
  if (it._subj) return it._subj;
  const head = String(it.title || "") + " " + String(it.desc || "").slice(0, 400) + " " + String(it.extra || "");
  it._subj = SUBJECTS.filter(s => s[2].test(head)).map(s => s[0]);
  if (!it._subj.length) it._subj = ["other"];
  return it._subj;
}
const SUBJECT_NAME = Object.fromEntries(SUBJECTS.map(s => [s[0], s[1]]).concat([["other", "❔ Baaki"]]));

// ---- KaagazKit web UI (ported from the Court Judgments Android app) ----
const DATA = "https://kaagazkit-faisla.pages.dev/";
const SC_PDF = "https://indian-supreme-court-judgments.s3.ap-south-1.amazonaws.com/data/pdf/";
const HC_PDF = "https://indian-high-court-judgments.s3.ap-south-1.amazonaws.com/data/pdf/";
const PAGE = 60, CACHE = "faisla-data-v1";
const mem = {};
let manifest = null, results = [], shown = 0, fresh = false, root = null;
const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ls = { get: (k, d) => { try { const v = localStorage.getItem("faisla." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem("faisla." + k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };

// data files are gzip JSON; manifest is plain JSON. Year files are kept in the browser cache (download once).
async function rawFetch(name) {
  const url = DATA + name, keep = /\.gz$/.test(name) && !fresh;
  let cache = null;
  try { cache = keep && self.caches ? await caches.open(CACHE) : null; } catch (e) { cache = null; }
  let res = cache ? await cache.match(url) : null;
  if (!res) {
    res = await fetch(url + (name === "manifest.json" || fresh ? "?t=" + Date.now() : ""), { cache: "no-store" });
    if (!res.ok) throw new Error("download " + res.status);
    if (cache) { try { await cache.put(url, res.clone()); } catch (e) { /* storage full: still works */ } }
  }
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) { // gzip (the server did not unpack it)
    if (!self.DecompressionStream) throw new Error("old browser");
    return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
  }
  return new TextDecoder().decode(buf);
}
async function getJSON(name) {
  if (mem[name] && !fresh) return mem[name];
  const j = JSON.parse(await rawFetch(name));
  mem[name] = j; return j;
}
async function getManifest() { if (!manifest || fresh) manifest = await getJSON("manifest.json"); return manifest; }

function norm(s) { return String(s || "").toLowerCase().replace(/[.,/()\-_:]/g, " ").replace(/\s+/g, " "); }
function itemSkel(it) { if (it.skel === undefined) it.skel = " " + it.text.split(" ").map(HINDI.skel).join(" ") + " "; return it.skel; }
function cnrOf(q) { const s = String(q || "").replace(/[\s\-\/]/g, "").toUpperCase(); return /^[A-Z]{4}\d{12}$/.test(s) ? s : ""; }
function inDates(it, d1, d2) { const d = String(it.date || "").slice(0, 10); return (!d1 || d >= d1) && (!d2 || d <= d2); }
function matcher(q) {
  const cnr = cnrOf(q);
  if (cnr) return it => String(it.cnr || "").toUpperCase() === cnr;
  const parts = HINDI.words(q).map(p => {
    if (p.plain !== undefined) { const w = norm(p.plain).trim(); return it => !w || it.text.includes(w); }
    if (p.any) { const alts = p.any.map(norm); return it => alts.some(a => it.text.includes(a)); }
    return it => !p.sk || itemSkel(it).includes(" " + p.sk + " ");
  });
  return it => parts.every(f => f(it));
}
function hlWords(q) { const out = []; HINDI.words(q).forEach(p => { if (p.plain !== undefined) out.push(...norm(p.plain).split(" ")); else if (p.any) out.push(...p.any); else if (p.latin) out.push(p.latin.replace(/aa/g, "a")); }); return out.filter(w => w && w.length > 1); }
function highlight(text, q) { let out = esc(text); hlWords(q).forEach(w => { out = out.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); }); return out; }
function status(msg) { const el = $("#fj-status"); if (el) el.innerHTML = msg; }
const busy = msg => status("⏳ " + msg);

const saved = () => ls.get("saved", []);
const isSaved = id => saved().some(x => x.id === id);
function toggleSave(item) { let list = saved(); if (list.some(x => x.id === item.id)) list = list.filter(x => x.id !== item.id); else list.unshift(Object.assign({}, item, { skel: undefined, _subj: undefined })); ls.set("saved", list.slice(0, 300)); }

function card(item, q) {
  const tags = [item.court, item.date, item.disposal].filter(Boolean).map(t => `<span class="fj-tag">${esc(t)}</span>`).join("") +
    subjectsOf(item).filter(s => s !== "other").slice(0, 2).map(s => `<span class="fj-tag fj-subj-tag">${esc(SUBJECT_NAME[s])}</span>`).join("");
  return `<article class="fj-card" data-id="${esc(item.id)}">
    <h3>${highlight(item.title, q)}</h3><div>${tags}</div>
    ${item.judge ? `<p class="fj-meta">👨‍⚖️ ${highlight(item.judge, q)}</p>` : ""}
    ${item.extra ? `<p class="fj-meta">${highlight(item.extra, q)}</p>` : ""}
    ${item.desc ? `<p class="fj-desc">${highlight(item.desc, q)}</p>` : ""}
    <div class="preset">
      ${item.pdf ? `<a class="button" href="${esc(item.pdf)}" target="_blank" rel="noopener noreferrer">📄 PDF kholo</a>` : `<span class="fj-meta">PDF uplabdh nahi</span>`}
      ${item.cnr ? `<button type="button" data-act="official">✔️ Official check</button>` : ""}
      <button type="button" data-act="save">${isSaved(item.id) ? "★ Saved" : "☆ Save"}</button>
      <button type="button" data-act="share">↗️ Share</button>
    </div></article>`;
}
let baseResults = [], subjectOn = "", lastQ = "";
function subjectBar() {
  if (!baseResults.length) return "";
  const n = {}; baseResults.forEach(r => subjectsOf(r).forEach(s => { n[s] = (n[s] || 0) + 1; }));
  const keys = Object.keys(n).sort((a, b) => n[b] - n[a]);
  if (keys.length < 2 && !subjectOn) return "";
  return `<div class="fj-subjects preset"><span class="fj-meta">📚 Vishay:</span><button type="button" data-subj=""${subjectOn ? "" : ' aria-pressed="true"'}>Sab ${baseResults.length.toLocaleString("en-IN")}</button>` +
    keys.map(k => `<button type="button" data-subj="${k}"${subjectOn === k ? ' aria-pressed="true"' : ""}>${SUBJECT_NAME[k]} ${n[k].toLocaleString("en-IN")}</button>`).join("") + `</div>`;
}
function setSubject(k) { subjectOn = k; results = k ? baseResults.filter(r => subjectsOf(r).includes(k)) : baseResults.slice(); shown = PAGE; render(lastQ, true); }
function render(q, keep) {
  if (!keep) { baseResults = results.slice(); subjectOn = ""; lastQ = q || ""; }
  const box = $("#fj-results");
  if (!results.length) { box.innerHTML = subjectBar() + `<p class="fj-empty">Kuch nahi mila. Doosre shabd ya saal try karo.</p>`; }
  else box.innerHTML = subjectBar() + results.slice(0, shown).map(r => card(r, q)).join("") + (shown < results.length ? `<button type="button" class="fj-more" id="fj-more">Aur dikhao (${(results.length - shown).toLocaleString("en-IN")} baaki)</button>` : "");
  const more = $("#fj-more"); if (more) more.onclick = () => { shown += PAGE; render(q, true); };
  $$("[data-subj]").forEach(b => b.onclick = () => setSubject(b.dataset.subj));
}
async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } }
function onClick(e) {
  const b = e.target.closest("button[data-act]"); if (!b) return;
  const id = b.closest(".fj-card").dataset.id, item = results.find(r => r.id === id) || saved().find(r => r.id === id); if (!item) return;
  const act = b.dataset.act;
  if (act === "official") { const url = item.id.startsWith("sc:") ? "https://www.sci.gov.in/judgements-case-no/" : "https://services.ecourts.gov.in/ecourtindia_v6/"; copy(item.cnr).then(ok => status(ok ? `🆔 CNR ${esc(item.cnr)} copy ho gaya — court ki site par paste karke milaan karo.` : `🆔 CNR: ${esc(item.cnr)} — court ki site par daal kar milaan karo.`)); window.open(url, "_blank", "noopener"); }
  if (act === "share") { const t = `${item.title}\n${item.court} · ${item.date}\n${item.pdf || ""}`; if (navigator.share) navigator.share({ text: t }).catch(() => {}); else copy(t).then(ok => status(ok ? "↗️ Copy ho gaya" : "")); }
  if (act === "save") { toggleSave(item); b.textContent = isSaved(item.id) ? "★ Saved" : "☆ Save"; }
}
function scItem(r) {
  const [title, pet, res, judge, cit, caseId, cnr, date, disp, desc, path, year] = r;
  return { id: "sc:" + (cnr || path), court: "Supreme Court", title: title || `${pet} vs ${res}`, date, disposal: disp, judge, desc,
    extra: [caseId, cit, cnr].filter(Boolean).join(" · "), cnr: cnr || "", pdf: path ? `${SC_PDF}year=${year}/english/${path}_EN.pdf` : "",
    text: norm([title, pet, res, judge, cit, caseId, cnr, desc, disp].join(" ")) };
}
function hcItem(r, court) {
  const [title, judge, cnr, date, disp, desc, bench, file, year] = r;
  return { id: "hc:" + (cnr || file) + ":" + date, court: court.name, title, date, disposal: disp, judge, desc, extra: [cnr, bench].filter(Boolean).join(" · "),
    cnr: cnr || "", pdf: file ? `${HC_PDF}year=${year}/court=${court.code}/bench=${bench}/${file}` : "", text: norm([title, judge, cnr, desc, disp].join(" ")) };
}
const PH = "Party / case no. / vishay — Hindi ya English (jaise: राम लाल, जमानत)";
const modesHtml = `<div class="full preset fj-modes" role="group" aria-label="Search ka tareeka"><button type="button" data-mode="name" aria-pressed="true">🔍 Naam / vishay</button><button type="button" data-mode="date" aria-pressed="false">📅 Tareekh</button><button type="button" data-mode="cnr" aria-pressed="false">🆔 CNR</button></div>`;
function modeSwitch(onMode) {
  let mode = "name";
  $$(".fj-modes button").forEach(b => b.onclick = () => {
    mode = b.dataset.mode; $$(".fj-modes button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    $$("[data-show]").forEach(e => { e.hidden = e.dataset.show !== mode; });
    $("#fj-q").placeholder = mode === "cnr" ? onMode.cnrPh : mode === "date" ? "Naam / vishay (khaali chhodo to us tareekh ke sab)" : PH;
  });
  return () => mode;
}
function bindRun(run) { $("#fj-go").onclick = run; $("#fj-q").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); run(); } }); }

async function showSC() {
  $("#fj-view").innerHTML = `${modesHtml}<label class="full">Khojo<input id="fj-q" type="search" autocomplete="off" placeholder="${PH}"></label>
    <label data-show="name">Saal se<select id="fj-from"></select></label><label data-show="name">Saal tak<select id="fj-to"></select></label>
    <label data-show="date" hidden>Tareekh se<input id="fj-d1" type="date"></label><label data-show="date" hidden>Tareekh tak<input id="fj-d2" type="date"></label>
    <button type="button" class="button full" id="fj-go">🔍 Dhoondho</button><p class="full fj-meta" id="fj-status">Supreme Court ke ~43,000 faisle (1950 se). Pehli baar ~2 MB data aayega, phir browser mein rahega.</p><div class="full" id="fj-results"></div>`;
  const m = await getManifest().catch(() => null);
  const [y0, y1] = (m && m.sc && m.sc.years.length) ? m.sc.years : [1950, new Date().getFullYear()];
  const from = $("#fj-from"), to = $("#fj-to");
  for (let y = y1; y >= y0; y--) { from.insertAdjacentHTML("beforeend", `<option>${y}</option>`); to.insertAdjacentHTML("beforeend", `<option>${y}</option>`); }
  from.value = String(y0); to.value = String(y1);
  if (m) status(`Supreme Court: ${m.sc.count.toLocaleString("en-IN")} faisle · data ${esc(m.updated_utc.slice(0, 10))}`); else status("❌ Data ki list nahi aayi. Internet check karke page dobara kholo.");
  const mode = modeSwitch({ cnrPh: "CNR number (jaise SCIN010012342020)" });
  bindRun(async () => {
    const q = $("#fj-q").value.trim();
    busy("Supreme Court ka data khul raha hai… (pehli baar thoda time)");
    let data; try { data = await getJSON(m ? m.sc.file : "sc.json.gz"); } catch (e) { status("❌ Data download nahi hua. Internet check karo."); return; }
    if (!data.items) data.items = data.rows.map(scItem);
    let a = Math.min(+from.value, +to.value), b = Math.max(+from.value, +to.value), d1 = "", d2 = "";
    if (mode() === "date") { d1 = $("#fj-d1").value; d2 = $("#fj-d2").value || d1; if (!d1) { status("📅 Pehle 'Tareekh se' chuno"); return; } if (d2 < d1) [d1, d2] = [d2, d1]; a = +d1.slice(0, 4); b = +d2.slice(0, 4); }
    if (mode() === "cnr") { if (!cnrOf(q)) { status("🆔 Sahi CNR likho: 4 akshar + 12 ank (jaise SCIN010012342020)"); return; } a = 0; b = 9999; }
    const ok = q ? matcher(q) : () => true;
    results = data.items.filter(it => { const y = +String(it.date).slice(0, 4); return y >= a && y <= b && inDates(it, d1, d2) && ok(it); });
    shown = PAGE; status(`${results.length.toLocaleString("en-IN")} faisle mile` + (q ? ` "${esc(q)}" ke liye` : "")); render(q);
  });
}
async function showHC() {
  $("#fj-view").innerHTML = `${modesHtml}<label class="full">High Court<select id="fj-court"></select></label><label class="full" data-show="name">Saal<select id="fj-year"></select></label>
    <label data-show="date" hidden>Tareekh se<input id="fj-d1" type="date"></label><label data-show="date" hidden>Tareekh tak<input id="fj-d2" type="date"></label>
    <label class="full">Khojo<input id="fj-q" type="search" autocomplete="off" placeholder="${PH}"></label>
    <button type="button" class="button full" id="fj-go">🔍 Dhoondho</button><p class="full fj-meta" id="fj-status">Court aur saal chuno. Us saal ki list aayegi, phir uske andar search.</p><div class="full" id="fj-results"></div>`;
  busy("Courts ki list aa rahi hai…");
  let m; try { m = await getManifest(); } catch (e) { status("❌ List download nahi hui. Internet check karo."); return; }
  const court = $("#fj-court"), year = $("#fj-year");
  court.innerHTML = m.hc.map((c, i) => `<option value="${i}">${esc(c.name)} (${c.shards.reduce((s, x) => s + x.count, 0).toLocaleString("en-IN")})</option>`).join("");
  const fillYears = () => { const c = m.hc[+court.value]; year.innerHTML = c.shards.map((s, i) => `<option value="${i}">${esc(s.label)} — ${s.count.toLocaleString("en-IN")} faisle (${(s.bytes / 1e6).toFixed(1)} MB)</option>`).join(""); };
  court.onchange = fillYears; fillYears();
  status(`${m.hc.length} High Courts · ${(m.hc_count || 0).toLocaleString("en-IN")} faisle · data ${esc(m.updated_utc.slice(0, 10))}`);
  const mode = modeSwitch({ cnrPh: "CNR number (jaise UPHC010012342024)" });
  const shardYears = s => /^\d{4}$/.test(s.label) ? [+s.label, +s.label] : /^(\d{3})0s$/.test(s.label) ? [+s.label.slice(0, 4), +s.label.slice(0, 4) + 9] : [0, 9999];
  const learn = (c, rows) => { const map = ls.get("cnrPrefix", {}); const r = rows.find(x => x[2]); if (r) { map[String(r[2]).slice(0, 4).toUpperCase()] = c.code; ls.set("cnrPrefix", map); } };
  const scan = async (c, shards, ok, label, stop) => {
    results = [];
    for (let i = 0; i < shards.length; i++) { const s = shards[i];
      for (let k = 0; k < s.files.length; k++) {
        busy(`${esc(c.name)} — ${esc(label)} · ${esc(s.label)} (${i + 1}/${shards.length})${s.files.length > 1 ? ` hissa ${k + 1}/${s.files.length}` : ""}…`);
        let data; try { data = await getJSON(s.files[k]); } catch (e) { status("❌ Data download nahi hua. Internet check karo."); return false; }
        learn(c, data.rows); for (const r of data.rows) { const it = hcItem(r, c); if (ok(it)) results.push(it); }
        delete mem[s.files[k]];
      }
      if (stop && results.length) break;
    }
    return true;
  };
  bindRun(async () => {
    const c = m.hc[+court.value], q = $("#fj-q").value.trim();
    if (mode() === "date") {
      let d1 = $("#fj-d1").value, d2 = $("#fj-d2").value || d1; if (!d1) { status("📅 Pehle 'Tareekh se' chuno"); return; } if (d2 < d1) [d1, d2] = [d2, d1];
      const shards = c.shards.filter(s => { const [a, b] = shardYears(s); return b >= +d1.slice(0, 4) && a <= +d2.slice(0, 4); });
      if (!shards.length) { status("Is tareekh ka data is court mein nahi hai"); return; }
      const okq = q ? matcher(q) : () => true;
      if (!(await scan(c, shards, it => inDates(it, d1, d2) && okq(it), "tareekh", false))) return;
      results.sort((x, y) => String(y.date).localeCompare(String(x.date))); shown = PAGE;
      status(`${results.length.toLocaleString("en-IN")} faisle mile — ${esc(c.name)}, ${d1}${d2 !== d1 ? " se " + d2 : ""}` + (q ? ` · "${esc(q)}"` : "")); render(q); return;
    }
    if (mode() === "cnr") {
      const cnr = cnrOf(q); if (!cnr) { status("🆔 Sahi CNR likho: 4 akshar + 12 ank (jaise UPHC010012342024)"); return; }
      let cc = c; const code = ls.get("cnrPrefix", {})[cnr.slice(0, 4)], idx = m.hc.findIndex(x => x.code === code); if (idx >= 0) { cc = m.hc[idx]; court.value = String(idx); fillYears(); }
      const fy = +cnr.slice(-4), shards = cc.shards.filter(s => shardYears(s)[1] >= fy).sort((x, y) => shardYears(x)[0] - shardYears(y)[0]);
      if (!(await scan(cc, shards, it => String(it.cnr || "").toUpperCase() === cnr, "CNR " + cnr, true))) return;
      shown = PAGE; status(results.length ? `🆔 ${cnr} — ${results.length} faisla mila (${esc(cc.name)})` : `🆔 ${cnr} — ${esc(cc.name)} mein nahi mila. Court sahi chuna hai? (CNR ke pehle 4 akshar court batate hain)`); render(""); return;
    }
    const s = c.shards[+year.value];
    if (!(await scan(c, [s], q ? matcher(q) : () => true, "saal", false))) return;
    shown = PAGE; status(`${results.length.toLocaleString("en-IN")} faisle mile — ${esc(c.name)}, ${esc(s.label)}` + (q ? ` · "${esc(q)}"` : "")); render(q);
  });
}
function showSaved() {
  $("#fj-view").innerHTML = `<p class="full fj-meta" id="fj-status"></p><div class="full" id="fj-results"></div>`;
  results = saved(); shown = results.length;
  status(results.length ? `⭐ ${results.length} saved faisle (sirf is browser mein)` : "Abhi kuch saved nahi. Kisi faisle par ☆ Save dabao.");
  if (results.length) render(""); else $("#fj-results").innerHTML = "";
}
function go(tab) {
  $$(".fj-tabs button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tab === tab)));
  results = []; shown = 0;
  if (tab === "hc") showHC(); else if (tab === "saved") showSaved(); else showSC();
}
function mount(el) {
  root = el;
  el.innerHTML = `<div class="full preset fj-tabs" role="group" aria-label="Court"><button type="button" data-tab="sc" aria-pressed="true">🏛️ Supreme Court</button><button type="button" data-tab="hc" aria-pressed="false">⚖️ High Court</button><button type="button" data-tab="saved" aria-pressed="false">⭐ Saved</button></div>
    <div class="fields fj-view" id="fj-view"></div>
    <p class="fj-meta">📚 Data: Supreme Court (sci.gov.in) aur eCourts judgment portal ki copy — Amazon Open Data par "Indian Supreme Court / High Court Judgments" (CC-BY-4.0, Pradeep Vanga / Dattam Labs). PDF court ki original PDF hai. <b>Ye official court site nahi hai</b> — zaroori kaam ke liye "✔️ Official check" se court ki site par milaan karein. <button type="button" class="fj-link" id="fj-refresh">Data refresh karo</button></p>`;
  $$(".fj-tabs button").forEach(b => b.onclick = () => go(b.dataset.tab));
  el.addEventListener("click", onClick);
  $("#fj-refresh").onclick = async () => { Object.keys(mem).forEach(k => delete mem[k]); manifest = null; try { await caches.delete(CACHE); } catch (e) { /* no cache API */ } fresh = true; setTimeout(() => { fresh = false; }, 60000); go("sc"); };
  go("sc");
}
return { mount, _items: { scItem, hcItem, matcher, cnrOf } };

})();
