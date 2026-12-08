import fs from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import JSZip from "jszip";
import {DOMParser,XMLSerializer} from "@xmldom/xmldom";
import {planningTask,planningWorksheet,workingDaysBetween} from "./planning-data.js";
import {detachProposalTemplate} from "./proposal-template.js";
import {assertProposalDocumentStructure} from "./manload-proposal.js";
const source=fileURLToPath(new URL("../../Ref/5. SC202512-03-ECQSG_Empyrion_Digital_Internal_Audit_Plan_v2.0.docx",import.meta.url));
const W="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const all=(n,t)=>Array.from(n.getElementsByTagName("w:"+t));
const children=n=>Array.from(n.childNodes).filter(x=>x.nodeType===1);
const text=n=>all(n,"t").map(x=>x.textContent).join("");
const remove=n=>n.parentNode.removeChild(n);
const unknown="[TO BE CONFIRMED]";
const clean=v=>String(v??"").trim();
const dateLabel=d=>new Date(d+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
const datesBetween=(a,b)=>{
 if(!(workingDaysBetween(a,b)>0))return [];
 const result=[];for(let t=Date.parse(a+"T00:00:00Z");t<=Date.parse(b+"T00:00:00Z");t+=86400000){const d=new Date(t);if(d.getUTCDay()>0&&d.getUTCDay()<6)result.push(d.toISOString().slice(0,10));if(result.length>60)throw Error("Audit schedule exceeds 60 working days.");}return result;
};
export function auditPlanInputs(data){
 const plan=data.plan||{},brief=data.brief||{},team=data.team||[];
 const auditTasks=(data.phases||[]).filter(t=>/^internal audit$/i.test(clean(t.phase_name)));
 const task=auditTasks.length===1?planningTask(auditTasks[0],team,planningWorksheet(plan.delivery_mode)):null;
 const explicit=brief.is_approved===1&&brief.audit_start&&brief.audit_end;
 const dates=explicit?datesBetween(brief.audit_start,brief.audit_end):task?datesBetween(task.start_date,task.end_date):[];
 const mode=task?.onsite_days>0&&task?.offsite_days>0?"Hybrid":task?.onsite_days>0?"Onsite":task?.offsite_days>0?"Remote":unknown;
 const allocated=task?.teamAllocations||[];
 const assigned=allocated.length?allocated:task?.responsible_members?team.filter(m=>task.responsible_members.split(",").map(clean).includes(m.display_name)).map(m=>({name:m.display_name,role:m.role_title})): [];
 return {dates,mode,assigned,task,explicit:!!explicit,conflict:!!(explicit&&task?.start_date&&(brief.audit_start!==task.start_date||brief.audit_end!==task.end_date))};
}
export async function exportAuditPlanTemplate(data){
 const bytes=await fs.readFile(source);
 if(createHash("sha256").update(bytes).digest("hex")!=="0eeb67b4a1477404510633a72a6e85b89b76b6a255a6e1b4593757259b8fc301")throw Error("Audit Plan source template changed; review the mapping.");
 const zip=await JSZip.loadAsync(bytes),parser=new DOMParser(),serializer=new XMLSerializer();
 const parse=async p=>parser.parseFromString(await zip.file(p).async("string"),"application/xml");
 const save=(p,d)=>zip.file(p,serializer.serializeToString(d));
 const doc=await parse("word/document.xml"),body=all(doc,"body")[0],b=children(body);
 const rows=n=>children(n).filter(x=>x.nodeName==="w:tr"),cells=n=>children(n).filter(x=>x.nodeName==="w:tc");
 function write(n,v){
   const ts=all(n,"t");if(!ts.length){if(!v)return;const p=all(n,"p")[0],r=doc.createElementNS(W,"w:r"),t=doc.createElementNS(W,"w:t");t.textContent=v;r.appendChild(t);p.appendChild(r);return;}
   ts[0].textContent=String(v??"");ts[0].setAttribute("xml:space","preserve");for(const t of ts.slice(1))t.textContent="";
 }
 function replace(n,from,to){for(const t of all(n,"t"))if(t.textContent.includes(from))t.textContent=t.textContent.split(from).join(to);}
 const plan=data.plan||{},brief=data.brief||{},project=data.project||{},client=data.client||{};
 const customer=plan.manload_customer_name||client.end_user||client.legal_name||project.client||unknown,code=plan.manload_project_code||project.project_code||project.id||unknown;
 const {dates,mode,assigned,task,explicit,conflict}=auditPlanInputs(data);
 const dateText=dates.length?dates.every(d=>d.slice(0,7)===dates[0].slice(0,7))?dates.map(d=>Number(d.slice(8))).join(", ")+" "+new Date(dates[0]+"T00:00:00Z").toLocaleDateString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"}):dates.map(dateLabel).join("; "):unknown;
 const address=clean(client.registered_address)||unknown;
 const duration=dates.length?dates.length+" Working Days"+(mode===unknown?" (audit mode TBC)":" "+mode+" audit"):unknown;
 const values=[customer,address,code,"ISO/IEC 27001:2022 Information Security Management System (ISMS)",dateText,duration,"Internal Audit","1.0 (Draft)"];
 rows(b[5]).forEach((r,i)=>write(cells(r)[1],values[i]));
 replace(b[7],"Empyrion Digital",customer);replace(b[10],"Empyrion Digital",customer);
 write(b[18], "The Internal Audit is planned for "+(dates.length?dates.length+" working days on "+dateText:unknown)+". "+(mode===unknown?"Audit mode to be confirmed.":mode+" audit, based on C2 Manload allocation.")+" Proposed sessions: 09:00–17:00, with a one-hour lunch break. Confirm time zone and availability."+ (conflict?" Approved audit dates differ from C2 Timeline; reconcile before issue.":""));
 if(mode==="Remote")write(b[23],"Observation: Remote walkthrough and direct observation of security measures, systems, and configurations where applicable.");
 // Retain reference domains, but do not present example department names as client facts.
 const dept=clean(plan.in_scope_departments),scope=clean(brief.project_scope||(planningWorksheet(plan.delivery_mode)==="offsiteSheet"?plan.offsite_scope:plan.onsite_scope)||project.scope_of_work);
 write(b[27],"The audit covers the following ISO/IEC 27001:2022 control themes. In-scope departments: "+(dept||unknown)+(plan.in_scope_headcount?"; people: "+plan.in_scope_headcount:"")+". Department mapping and applicable controls are subject to confirmation.");
 for(const r of rows(b[29]).slice(1))write(cells(r)[2],unknown);
 // The reference skips Clause 8 despite its stated criteria of Clauses 4–10.
 const clause8=rows(b[29])[2].cloneNode(true);["Clause 8","Operation – operational planning and control, risk assessment and risk treatment",unknown].forEach((v,i)=>write(cells(clause8)[i],v));b[29].insertBefore(clause8,rows(b[29])[3]);
 const teamTable=b[32],teamRow=rows(teamTable)[1].cloneNode(true);
 for(const r of rows(teamTable).slice(1))remove(r);
 const roster=assigned.length?assigned:[{name:unknown,role:"Auditor"}];
 for(const m of roster){const r=teamRow.cloneNode(true);["Assigned auditor ("+(m.role||"role TBC")+")",m.name,"Conduct assigned audit sessions, review evidence and prepare findings. Lead Auditor designation and independence to be confirmed."].forEach((v,i)=>write(cells(r)[i],v));teamTable.appendChild(r);}
 write(b[36],"Proposed assessment schedule derived from the reference control themes and planned audit dates. Auditee roles, times, evidence and applicability must be confirmed before issue. Expected evidence is illustrative, not evidence already obtained.");
 // Keep page 1 intact without changing font or table widths.
 for(const i of [0,3,8,16,19]){
   const sp=all(b[i],"spacing")[0];if(sp)sp.setAttributeNS(W,"w:after",String(Math.max(0,Number(sp.getAttribute("w:after"))-100)));
 }
 const originalTables=[b[38],b[42],b[44]];
 const sessionRows=originalTables.flatMap(t=>rows(t).slice(2)).filter(r=>cells(r).length===4);
 // Use the template's control topics and evidence, not its customer-specific department assignments.
 const topics=sessionRows.filter(r=>!(/opening|wrap-up|closing meeting|^Empty$/i.test(text(cells(r)[1])))).map(r=>({topic:text(cells(r)[1]).trim(),evidence:all(cells(r)[3],"p").map(text).filter(Boolean).join("; ").trim().replace(/MS365 & Cloud security/g,"Cloud security (where applicable)")}));
 topics.push({topic:"Clause 8 – Operation",evidence:"Operational planning records, risk assessment and treatment records (where applicable)"},{topic:"Physical security and ISMS performance evaluation",evidence:"Physical security evidence, monitoring and measurement records, internal audit and management review records (where applicable)"});
 const open={topic:"Opening Meeting: confirm audit scope, objectives, team and agenda",evidence:"Confirmed scope, agenda, logistics and audit arrangements"},close={topic:"Closing Meeting: present preliminary findings and agree next steps",evidence:"Preliminary findings, nonconformities and proposed corrective action timeline"};
 const scheduleDates=dates.length?dates:[null],count=scheduleDates.length;
 const slots=[["09:00–09:30",30],["09:30–10:30",60],["10:30–12:00",90],["13:00–14:00",60],["14:00–15:00",60],["15:00–16:30",90],["16:30–17:00",30]];
 const styleTable=originalTables[0].cloneNode(true),styleRows=rows(styleTable),rowStyles=[styleRows[2],styleRows[3]],lunchStyle=styleRows[6],pageBreak=b[40].cloneNode(true);
 for(const n of b.slice(38,47))remove(n);
 let topicIndex=0;
 for(let i=0;i<count;i++){
   const t=styleTable.cloneNode(true),rr=rows(t);
   write(cells(rr[0])[0],"Day "+(i+1)+" – "+(scheduleDates[i]?new Date(scheduleDates[i]+"T00:00:00Z").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}):unknown)+"  (09:00 – 17:00)");
   for(const r of rr.slice(2))remove(r);
   const remaining=topics.length-topicIndex,quota=Math.ceil(remaining/(count-i)),daily=topics.slice(topicIndex,topicIndex+quota);topicIndex+=quota;
   const middle=slots.slice(1,-1);
   const batches=middle.map((_,j)=>daily.length<=middle.length?daily.slice(j,j+1):daily.slice(Math.floor(j*daily.length/middle.length),Math.floor((j+1)*daily.length/middle.length)));
   const items=[i===0?open:{topic:"Day "+(i+1)+" Opening / recap",evidence:"Previous day observations and session confirmation"},...batches.map(batch=>batch.length?{topic:batch.map(v=>v.topic).join("; "),evidence:batch.map(v=>v.evidence).join("; ")}:{topic:"Evidence review / follow-up (proposed)",evidence:"Outstanding evidence and clarification"}),i===count-1?close:{topic:"Day "+(i+1)+" Wrap-up",evidence:"Preliminary observations and outstanding items"}];
   items.forEach((item,j)=>{
     if(j===3)t.appendChild(lunchStyle.cloneNode(true));
     const r=rowStyles[j%2].cloneNode(true);[slots[j][0],item.topic,j===0||j===6?"Audit team / relevant representatives (TBC)":"Relevant auditee (TBC)",item.evidence].forEach((v,k)=>write(cells(r)[k],v));t.appendChild(r);
   });
   if(i)body.insertBefore(pageBreak.cloneNode(true),b[47]);body.insertBefore(t,b[47]);
 }
 body.insertBefore(pageBreak.cloneNode(true),b[47]);
 write(b[50],"The schedule is subject to adjustment based on evidence availability and audit conditions. Changes will be communicated by the designated audit lead.");
 if(scope){const p=b[49].cloneNode(true);write(p,"Project scope reference: "+scope.replace(/\s+/g," "));body.insertBefore(p,b[53]);}
 for(const h of all(doc,"highlight"))remove(h);
 for(const p of all(doc,"p")){p.removeAttribute("w14:paraId");p.removeAttribute("w14:textId");}
 assertProposalDocumentStructure(doc);
 save("word/document.xml",doc);
 for(const p of Object.keys(zip.files).filter(n=>/^word\/header\d+\.xml$/.test(n))){const d=await parse(p);const ts=all(d,"t");const start=ts.findIndex(t=>t.textContent.includes("SC202512-03-"));
   if(start<0||!ts[start+1]?.textContent.includes("ECQSG"))throw Error("Audit Plan header mapping changed.");
   ts[start].textContent=ts[start].textContent.replace("SC202512-03-",code);ts[start+1].textContent=ts[start+1].textContent.replace("ECQSG","");
   save(p,d);}
 await detachProposalTemplate(zip);
 if(zip.file("docProps/core.xml")){const d=await parse("docProps/core.xml");for(const n of children(d.documentElement))if(["title","subject","description","creator","lastModifiedBy","keywords"].includes(n.localName))n.textContent=n.localName==="title"?"Internal Audit Plan - "+code:"SC Control Center";save("docProps/core.xml",d);}
 for(const p of Object.keys(zip.files).filter(n=>/^word\/(document|header\d+)\.xml$/.test(n))){
   const d=await parse(p);if(/Empyrion Digital|SC202512-03-ECQSG/i.test(text(d)))throw Error("Sample customer data remains in Audit Plan.");
 }
 return zip.generateAsync({type:"nodebuffer",compression:"DEFLATE"});
}
