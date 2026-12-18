import {ask} from "./scope-plan.js";

const sum=tasks=>tasks.reduce((n,t)=>n+t.days,0);
const norm=s=>s.toLowerCase().replace(/\s+/g," ").trim();
const roundMD=h=>Math.ceil(h/4)/2;
const equalList=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const label=t=>t.refs.join(", ");
const content=t=>t.quote.replace(/^(?:p\.\d+ )?Clause \S+ /gm,"");
const training=/(?:training|อบรม|หลักสูตร|workshops?)/i;
const standards=t=>Array.from(content(t).matchAll(/ISO\s*(?:\/?\s*I?E?C\s*)?(\d{4,5}(?:-\d+)?)/gi),m=>m[1]);

// A minimum contact time is not a calendar span. Only a simple, unambiguous
// single-trainer delivery can be priced from hours without extra user input.
export function trainingHours(text){
  if(!training.test(text))return null;
  const matches=Array.from(text.matchAll(/(\d+(?:\.\d+)?)\s*(?:ชั่วโมง|hours?\b|hrs?\b)/gi));
  if(!matches.length)return null;
  const hours=matches.map(m=>Number(m[1]));
  const quantities=text.replace(/(?:ISO\/?(?:IEC|EC)?\s*)?\d{4,5}-\d/gi,"");
  if(hours.some(h=>h<=0)||/\d\s*[-–]\s*\d|per day|ต่อวัน|\d+\s*(?:วัน|คน|trainers?\b|days?\b)/i.test(quantities))return {ambiguous:true};
  const repeats=[...quantities.matchAll(/(\d+)\s*(?:(?:รุ่น|รอบ|ครั้ง)\s*(?:รุ่นละ|รอบละ|ครั้งละ)|(?:sessions?|groups?|cohorts?)\s*(?:of|each|at|[x×])|[x×])\s*(?=\d+(?:\.\d+)?\s*(?:ชั่วโมง|hours?\b|hrs?\b))/gi)];
  if(hours.length===1&&repeats.length===1&&+repeats[0][1]>0){
    const sessions=+repeats[0][1];
    return {sessions,hours:hours[0]*sessions};
  }
  if(/ต่อรุ่น|รุ่นละ|per (?:group|session)|\d+\s*(?:รุ่น|รอบ|ครั้ง|sessions?\b|groups?\b|cohorts?\b)/i.test(quantities))return {ambiguous:true};
  const courses=Array.from(text.matchAll(/จำนวน\s*(\d+)\s*หลักสูตร/g),m=>Number(m[1]));
  if(courses.length&&(courses.length!==hours.length||courses.some(n=>n!==1)))return {ambiguous:true};
  if(hours.length>1&&!courses.length)return {ambiguous:true};
  return {hours:hours.reduce((n,h)=>n+h,0),sessions:hours.length};
}

function checkHours(task,report){
  const h=trainingHours(content(task));
  if(!h)return;
  const old=task.days;
  if(h.ambiguous||!training.test(task.description)){
    report.flags.push(label(task)+" · Check training duration, sessions and trainers.");return;
  }
  const delivery=roundMD(h.hours);
  const extras=/prepar|design|material|report|travel|follow.up|develop|draft|(?:[2-9]|two|three) (?:trainers|people|auditors)/i.test(task.reason);
  if(extras||task.onsite&&task.offsite||delivery>100){
    report.flags.push(label(task)+" · "+h.hours+" contact hours. Verify preparation, travel and staffing separately.");
    if(delivery>100||task.days>=delivery)return;
  }
  const days=delivery;
  if(task.onsite)task.onsite=days-task.offsite;else task.offsite=days;
  task.days=days;
  const originalReason=task.reason;
  task.reason=h.sessions+" session(s), "+h.hours+" contact hours × 1 trainer ÷ 8 h/MD, rounded up to 0.5 MD. Delivery only; verify preparation, travel and separate attendance dates.";
  report.adjustments.push({refs:label(task),before:old,after:days,originalReason,reason:task.reason});
}

const genericPairs=new Set(["management system","service management","plan development","operational procedures","certification readiness","core business"]);
function tokens(t){
  const words=norm(t.description).match(/[a-z]{3,}/g)?.filter(w=>!["the","for","with","and","from","into","per","iso","iec","isms","based","using"].includes(w))||[];
  return new Set(words.slice(1).map((w,i)=>words[i]+" "+w));
}

// Reconcile enumerated outputs with the actual activities, not just the
// model's suggested IDs. Do not drop a bundle if even one output lacks a match.
function outputWords(s){
  return [...new Set((norm(s).match(/[a-z0-9]+/g)||[])
    .filter(w=>!["the","of","on","to","and","an","for","with","a"].includes(w))
    .map(w=>w.replace(/ies$/,"y").replace(/(?:ing|ed|s)$/,"")))];
}
function bundleMatch(t,tasks){
  if(t.due.length||!t.description.includes(","))return null;
  const parts=t.description.split(/,\s*(?:and\s+)?|\s+and\s+/i);
  const targets=new Set();
  const outputs=[];
  for(const part of parts){
    const [name,...qualifiers]=part.split(/\s+for\s+/i);
    const words=outputWords(name);
    if(words.length<2)return null;
    const matches=tasks.filter(x=>x!==t&&x.due.length&&!training.test(x.description)&&
      words.every(w=>outputWords(x.description).includes(w)));
    if(matches.length!==1)return null;
    if(qualifiers.length){
      // Scope qualifiers must occur in the same TOR context.
      const corpus=outputWords(content(t)+" "+tasks.filter(x=>/scope|boundary/i.test(x.description)||(!x.due.length&&/consult|ให้คำปรึกษา/i.test(content(x)))).map(x=>x.description+" "+content(x)).join(" "));
      if(!outputWords(qualifiers.join(" ")).every(w=>corpus.includes(w)))return null;
    }
    targets.add(tasks.indexOf(matches[0])+1);
    outputs.push(name+" → "+label(matches[0]));
  }
  if(targets.size<2)return null;
  return {id:tasks.indexOf(t)+1,coveredBy:[...targets],why:outputs.join("; "),bundle:true};
}

export function reviewEffort(tasks,suggestions=[]){
  const report={before:sum(tasks),adjustments:[],flags:[]};
  const removed=new Set(),used=new Set();
  const links=[];
  for(const [i,t] of tasks.entries()){
    const earlier=tasks.findIndex((other,j)=>j<i&&norm(content(other))===norm(content(t))&&
      norm(t.description)===norm(other.description)&&equalList(t.due,other.due)&&t.role===other.role&&
      !training.test(content(t))&&!/repeat|ครั้งที่|รอบที่|stage \d/i.test(content(t)));
    if(earlier>=0)links.push({id:i+1,coveredBy:[earlier+1],why:"Identical scope, activity, role and deadline.",exact:true});
  }
  for(const t of tasks){
    const match=bundleMatch(t,tasks);
    if(match)links.push(match);
  }
  for(const row of suggestions){
    if(!Number.isInteger(row?.id)||!Array.isArray(row.coveredBy)||typeof row.why!=="string"||row.why.trim().length<10)continue;
    links.push({id:row.id,coveredBy:[...new Set(row.coveredBy)],why:row.why.slice(0,300)});
  }
  for(const {id,coveredBy,why,exact,bundle} of links){
    const t=tasks[id-1];
    if(!t||used.has(t)||removed.has(t)||!coveredBy.length||coveredBy.length>10||
      coveredBy.some(n=>!Number.isInteger(n)||!tasks[n-1]||n===id||removed.has(tasks[n-1])))continue;
    const targets=coveredBy.map(n=>tasks[n-1]);
    // Never infer that separate contractual deadlines, standards or courses are interchangeable.
    const eligible=bundle&&!t.due.length&&targets.length>=2&&targets.every(x=>x.due.length)&&
      !training.test(content(t))&&!/\d+\s*(?:วัน|เดือน|days?|months?|ชั่วโมง|hours?)/i.test(content(t))&&
      standards(t).every(n=>targets.some(x=>standards(x).includes(n)||x.description.includes(n)||content(x).includes(n)))&&
      /consult|ให้คำปรึกษา|overview|overall|support|ภาพรวม/i.test(content(t));
    if(!exact&&!eligible){report.flags.push(label(t)+" · Check possible overlap with "+targets.map(label).join("; ")+". "+why);continue;}
    report.adjustments.push({refs:label(t),before:t.days,after:0,reason:why,coveredBy:targets.map(label)});
    removed.add(t);
    for(const target of targets){
      used.add(target);
      target.alsoCovers=[...new Set([...(target.alsoCovers||[]),...t.refs])];
    }
  }
  const kept=tasks.filter(t=>!removed.has(t));
  const pairs=kept.map(tokens);
  kept.forEach((t,i)=>{
    checkHours(t,report);
    for(let j=0;j<i;j++){
      const shared=[...pairs[i]].filter(s=>pairs[j].has(s)&&!genericPairs.has(s));
      const a=standards(t),b=standards(kept[j]);
      if(shared.length<2&&a.length&&b.length&&!a.some(n=>b.includes(n)))continue;
      if(training.test(t.description)!==training.test(kept[j].description))continue;
      if(shared.length&&!training.test(t.description))
        report.flags.push(label(kept[j])+" ↔ "+label(t)+" · Check shared work: "+shared.join(", "));
    }
  });
  const sorted=kept.map(t=>t.days).sort((a,b)=>a-b);
  const median=sorted[Math.floor(sorted.length/2)];
  for(const t of kept)if(kept.length>=5&&t.days>median*3)
    report.flags.push(label(t)+" · "+t.days+" MD exceeds 3× the median task effort ("+median+" MD). Verify quantities.");
  report.after=sum(kept);
  return {kept,report};
}

export async function checkTorEffort(chat,tasks){
  let suggestions=[];
  const overview=tasks.some(t=>!t.due.length&&/ให้คำปรึกษา|consult|overview|overall|support|ภาพรวม/i.test(content(t)));
  if(overview&&tasks.some(t=>t.due.length)&&tasks.length<=80){
    const input=tasks.map((t,i)=>[i+1,t.due,t.description,content(t).slice(0,t.due.length?80:650)]);
    suggestions=await ask(chat,`Audit duplicated consulting effort. Each record is [id, delivery deadlines, proposed activity, TOR excerpt]. Find ONLY general advisory clauses without deadlines that are entirely covered by at least two more specific dated activities. Link the same deliverables e.g. certification body selection, documentation and readiness support. Do not merge different standards, training, phases, outputs or independent deadlines. Return {"overlaps":[{"id":1,"coveredBy":[2,3],"why":"name the matching outputs"}]} or {"overlaps":[]}. Use integer record IDs, not clause numbers. No effort estimates.`,input,1100,r=>{
      if(!Array.isArray(r.overlaps))throw Error("Expected overlaps list.");
      return r.overlaps;
    });
  }
  return reviewEffort(tasks,suggestions);
}
