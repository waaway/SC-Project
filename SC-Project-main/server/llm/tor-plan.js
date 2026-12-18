import {checkTorEffort} from "./effort-review.js";
import {ask, classifyScope} from "./scope-plan.js";
import {chunks,parseTor} from "../tor.js";

export async function readTor(chat,source,notes,service,progress=()=>{}){
  const tor=parseTor(source);
  const summaries=[];
  const fragments=tor.pages.flatMap(p=>Array.from(p.text.matchAll(/[\s\S]{1,12000}/gu),m=>[p.page,m[0]]));
  const parts=chunks(fragments,x=>x[1].length+30,16500);
  for(const pages of parts){
    progress("scope","TOR · "+(summaries.length+1)+" / "+parts.length);
    const summary=await ask(chat,"Read this TOR segment. Summarize actual work, delivery constraints, applicable standards and project type in up to 90 English words. Ignore procurement boilerplate, bidder credentials and penalties. Return JSON {\"scope\":\"...\"}.",pages,550,r=>{
      if(typeof r.scope!=="string"||r.scope.length>1400)throw Error("Expected short scope summary");
      return r.scope;
    });
    summaries.push(summary);
  }
  progress("scope","Classifying project");
  const context=[notes,...summaries].join("\n");
  const classification=await classifyScope(chat,context,service);
  return {tor,classification,context};
}

export function workUnits(tor){
  // A numbered parent supplies context. Its leaf clauses carry the effort.
  const units=[];
  const leaves=tor.leaves;
  for(const c of leaves){
    const parent=c.id.split(".").slice(0,-1).join(".");
    const group=units.at(-1);
    const staffing=tor.clauses.some(x=>x.id===parent&&/จัดหาทีม|คุณสมบัติ.*บุคลากร|บุคลากรหลัก|required personnel|staffing|team composition/i.test(x.text));
    const distinct=/หลักสูตร|อบรม|ฝึกสอน|training|workshop|audit|ตรวจประเมิน/i;
    if(parent.includes(".")&&group?.parent===parent&&group.items.length<4&&
      String(group.items[0].due)===String(c.due)&&(staffing||(!distinct.test(c.text)&&!group.items.some(x=>distinct.test(x.text))))){
      group.items.push(c);
    }else units.push({parent,items:[c]});
  }
  return units.map(({parent,items},i)=>({
    id:i+1,items,context:tor.clauses.filter(c=>parent===c.id||parent.startsWith(c.id+".")).map(c=>c.text).join(" ")
  }));
}

function validateRows(result,batch,roles){
  if(!Array.isArray(result.rows)||result.rows.length!==batch.length)throw Error("Return exactly one row per work package.");
  return batch.map(unit=>{
    const row=result.rows.find(r=>Array.isArray(r)&&Number(r[0])===unit.id);
    if(!row)throw Error("Missing package "+unit.id);
    const [,title,on,off,role,reason]=row;
    if(typeof reason!=="string"||reason.trim().length<12||/^(fixed price|time and materials|milestone based|on.?site(md)?|off.?site(md)?|hourly rate)[. ]*$/i.test(reason.trim()))throw Error("Missing effort calculation");
    if(![title,reason].every(s=>typeof s==="string"&&s.trim()&&s.length<=320)||
      ![on,off].every(n=>typeof n==="number"&&n>=0&&Number.isInteger(n*2))||on+off<=0||on+off>100||
      !Number.isInteger(role)||!roles[role-1])throw Error("Check task name, role index, reason and half-day effort for package "+unit.id);
    const refs=unit.items.map(c=>c.id);
    return {description:title.trim(),role:roles[role-1],onsite:on,offsite:off,days:on+off,reason,
      refs,due:unit.items[0].due,line:unit.items[0].line,
      quote:unit.items.map(c=>(c.page?"p."+c.page+" ":"")+"Clause "+c.id+" "+c.text).join("\n")};
  });
}

export async function estimateTor(chat,{tor,classification,context,roles,size,references,progress=()=>{}}){
  const units=workUnits(tor);
  if(!units.length)throw Error("No work requirements identified. Check the TOR.");
  const tasks=[];
  const packages=units.map(u=>({...u,input:[u.id,u.context,u.items.map(c=>[c.id,c.text])]}));
  const accepted=new Map();
  const history=references.map(r=>r.tasks.slice(0,16).map(t=>[t.name,t.days]));
  async function estimateBatch(batch,depth=0){
    progress("estimate",accepted.size+" / "+packages.length+" work packages validated"+(depth?" · retrying missing rows":""));
    const input={type:classification.type,size,scope:context,roles,history,
      packages:batch.map(u=>u.input)};
    const ids=batch.map(u=>u.id).join(", ");
    const rows=await ask(chat,`Estimate ISO consulting person-days. Estimate ONLY incremental work for each package [ID,parent context,clauses]. Never charge for background or parent twice. History is reference only. Never use contract duration as effort. For staffing credentials estimate selection and verification only. Respect training hours and name course topics. Return one object per ID in this JSON format:
{"rows":[{"id":1,"activity":"Specific activity and output with standard","role":"exact role title","onsite":0.5,"offsite":1,"calculation":"0.5 day workshop plus 1 day drafting and reviewing register"}]}.
Example is format only. Choose exact title from roles. Use numeric half-day increments, zero allowed in one field, sum positive. Give a specific short effort calculation, no billing terms. Return these IDs exactly once: `+ids,input,2400,r=>{
      if(!Array.isArray(r.rows))throw Error("Missing rows array");
      return r.rows.map(x=>[x?.id,x?.activity,x?.onsite,x?.offsite,roles.indexOf(x?.role)+1,x?.calculation]);
    });
    for(const unit of batch){
      const matching=rows.filter(r=>Array.isArray(r)&&Number(r[0])===unit.id);
      try{
        const [task]=validateRows({rows:matching},[unit],roles);
        accepted.set(unit.id,task);
      }catch{/* Only invalid or absent IDs are retried below. */}
    }
    const missing=batch.filter(u=>!accepted.has(u.id));
    if(!missing.length)return;
    if(depth>=3)throw Error("Expected one row per work package. Review clauses "+missing.flatMap(u=>u.items.map(c=>c.id)).join(", "));
    const step=Math.ceil(missing.length/2);
    for(let i=0;i<missing.length;i+=step)await estimateBatch(missing.slice(i,i+step),depth+1);
  }
  for(const batch of chunks(packages,u=>Math.max(1400,JSON.stringify(u.input).length),11200)){
    await estimateBatch(batch);
    tasks.push(...batch.map(u=>accepted.get(u.id)));
  }
  progress("estimate","Checking hours and duplicate activities");
  const {kept,report}=await checkTorEffort(chat,tasks);
  tor.effortReview=report;
  const phases=[];
  for(const t of kept){
    const name=t.due.length?"Delivery · "+t.due.join(" / "):"Scope · confirm delivery date";
    let phase=phases.find(p=>p.name===name);
    if(!phase){phase={name,tasks:[]};phases.push(phase);}
    phase.tasks.push(t);
  }
  if(phases.length>26)throw Error("More than 26 delivery groups. Split the TOR into separate projects.");
  phases.forEach((p,i)=>{
    p.tasks.forEach((t,j)=>t.code=String.fromCharCode(65+i)+(j+1));
    p.durationDays=Math.ceil(p.tasks.reduce((sum,t)=>sum+t.days,0));
  });
  return phases;
}
