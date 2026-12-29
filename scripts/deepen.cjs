/* Adds parts to chapters that exist: node scripts/deepen.cjs FILE. FILE has "@id" and, under it, "# title|board" and its lines as in data/lessons.
   They go after the chapter's last part. A chapter that already has 6 parts, or an id that is not there, stops the run before anything is written. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),dir=path.resolve(__dirname,"../data/lessons"),add=new Map();let id="";
for(const l of fs.readFileSync(process.argv[2],"utf8").split(/\r?\n/)){if(!l.trim())continue;if(l[0]==="@"){id=l.slice(1).trim();if(add.has(id))throw Error("Twice: "+id);add.set(id,[]);}else add.get(id).push(l);}
const files=fs.readdirSync(dir).filter(f=>f.endsWith(".txt")).map(f=>[f,fs.readFileSync(path.join(dir,f),"utf8")]);
for(const [id,lines] of add){const at=files.find(([,t])=>("\n"+t).includes(`\n@${id}|`));if(!at)throw Error("No chapter "+id);const s=("\n"+at[1]).indexOf(`\n@${id}|`),e=at[1].indexOf("\n~",s),n=at[1].indexOf("\n@",s+1);if(e<0||n>=0&&e>n)throw Error("No trick line: "+id);
 if((at[1].slice(s,e).match(/^# /gm)||[]).length!==4)throw Error("Not 4 parts: "+id);at[1]=at[1].slice(0,e)+"\n"+lines.join("\n")+at[1].slice(e);}
for(const [f,t] of files)fs.writeFileSync(path.join(dir,f),t);console.log("Deepened "+add.size+" chapters");
