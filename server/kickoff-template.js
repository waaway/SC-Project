import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import JSZip from "jszip";
import {DOMParser,XMLSerializer} from "@xmldom/xmldom";
import {createCanvas} from "@napi-rs/canvas";
import {organizationFigure} from "./proposal-figures.js";
import {planningTask,planningWorksheet,workingDaysBetween} from "./planning-data.js";
const source=fileURLToPath(new URL("../../Ref/4. SC202512-03-ECQSG-ProjectKickOff-V1.0.pptx",import.meta.url));
const A="http://schemas.openxmlformats.org/drawingml/2006/main", R="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const all=(n,t)=>Array.from(n.getElementsByTagName(t)), children=n=>Array.from(n.childNodes).filter(x=>x.nodeType===1), remove=n=>n.parentNode.removeChild(n);
const text=n=>all(n,"a:t").map(t=>t.textContent).join("");
const clean=v=>String(v??"").trim(), key=v=>clean(v).toLowerCase().replace(/[^a-z0-9]/g,"");
const tbc="[TO BE CONFIRMED]", DAY=86400000;
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||"")?Date.parse(v+"T00:00:00Z"):NaN;
const fmt=v=>Number.isFinite(date(v))?new Date(date(v)).toLocaleDateString("en-GB",{timeZone:"UTC"}):"TBC";
const weekday=d=>![0,6].includes(new Date(d).getUTCDay());
const advance=(d,n)=>{while(n>0){d+=DAY;if(weekday(d))n--;}return d;};
const total=n=>Math.round(n*100)/100;
function gantt(groups,tasks,customer,service){
 const rows=groups.flatMap(g=>{
   const ts=tasks.filter(t=>t.section_id===g.id),starts=ts.map(t=>date(t.start_date)).filter(Number.isFinite),ends=ts.map(t=>date(t.end_date)).filter(Number.isFinite);
   const start=starts.length?Math.min(...starts):NaN,end=Number.isFinite(start)&&Number(g.duration_days)>0?advance(start,Math.ceil(Number(g.duration_days))-1):ends.length?Math.max(...ends):NaN;
   return [{phase:true,name:g.section_name,start,end},...ts.map(t=>({code:t.phase_code,name:t.phase_name,department:t.relevant_departments||"",start:date(t.start_date),end:date(t.end_date),duration:workingDaysBetween(t.start_date,t.end_date)}))];
 });
 const width=2500,h=110+rows.length*48,canvas=createCanvas(width,h),c=canvas.getContext("2d");
 const left=1220, bounds=[0,65,525,800,920,1050,1160,1220];
 const label=(s,x,y,w,sz=26,color="#111",bold=false,align="left")=>{c.font=(bold?"bold ":"")+sz+"px Arial";c.fillStyle=color;c.textAlign=align;c.fillText(String(s??""),x,y,Math.max(w,1));};
 const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 fill("#fff",0,0,width,h);fill("#d7d7d7",0,0,width,50);label("PROJECT TIMELINE: "+service,18,34,width-36,30,"#111",true);
 fill("#404040",0,50,left,60);["Code","Description","Relevant Departments","Progress","Start","End","Duration"].forEach((s,i)=>label(s,(bounds[i]+bounds[i+1])/2,86,bounds[i+1]-bounds[i]-8,22,"#fff",true,"center"));
 const dates=rows.flatMap(r=>[r.start,r.end]).filter(Number.isFinite), days=[];
 if(dates.length){
   const a=new Date(Math.min(...dates)),b=new Date(Math.max(...dates));
   const start=Date.UTC(a.getUTCFullYear(),a.getUTCMonth(),1),end=Date.UTC(b.getUTCFullYear(),b.getUTCMonth()+1,0);
   if((end-start)/DAY>4000)throw Error("Timeline exceeds supported date range.");
   for(let d=start;d<=end;d+=DAY)if(weekday(d))days.push(d);
 }
 const cell=days.length?(width-left)/days.length:0, months=[];
 for(const [i,d] of days.entries()){const m=new Date(d).toISOString().slice(0,7);if(months.at(-1)?.m!==m)months.push({m,i,n:1});else months.at(-1).n++;}
 fill("#808080",left,50,width-left,60);
 if(!days.length)label("Dates to be confirmed",left+(width-left)/2,86,width-left-20,26,"#fff",true,"center");
 for(const m of months){label(new Date(m.m+"-01T00:00:00Z").toLocaleDateString("en-GB",{month:"short",year:"numeric",timeZone:"UTC"}),left+(m.i+m.n/2)*cell,86,m.n*cell-6,24,"#fff",true,"center");}
 rows.forEach((r,i)=>{
   const y=110+i*48;fill(r.phase||i%2?"#efefef":"#fff",0,y,left,48);
   const ds=n=>Number.isFinite(n)?new Date(n).toLocaleDateString("en-GB",{timeZone:"UTC"}):"TBC";
   const vals=[r.code||"",r.name,r.department||"",r.phase?"Duration":"On Plan",ds(r.start),ds(r.end),r.duration??""];
   vals.forEach((s,j)=>label(s,j===1?bounds[j]+6:(bounds[j]+bounds[j+1])/2,y+31,bounds[j+1]-bounds[j]-10,24,"#111",!!r.phase,j===1?"left":"center"));
   if(r.phase){fill("#222",0,y,left,2);}
   for(const [j,d] of days.entries())if(d>=r.start&&d<=r.end)fill(r.phase?"#99CCFF":"#91CB77",left+j*cell,y+1,cell+0.3,46);
 });
 c.strokeStyle="#808080";c.lineWidth=4;c.setLineDash([20,12]);for(const m of months.slice(1)){const x=left+m.i*cell;c.beginPath();c.moveTo(x,110);c.lineTo(x,h);c.stroke();}
 c.setLineDash([]);c.strokeStyle="#111";c.lineWidth=5;c.strokeRect(2,50,width-4,h-52);c.beginPath();c.moveTo(left,50);c.lineTo(left,h);c.stroke();
 return {bytes:canvas.toBuffer("image/png"),width,height:h};
}
export async function exportKickoffTemplate(data){
 const bytes=await fs.readFile(source);
 if(createHash("sha256").update(bytes).digest("hex")!=="134929a938dcac7dc7adf3ef5c80fa4cea388b9123cb8f62ea6752ed27fdab5e")throw Error("Kick-off source template changed; review slide mapping.");
 const zip=await JSZip.loadAsync(bytes),parser=new DOMParser(),ser=new XMLSerializer();
 const parse=async p=>parser.parseFromString(await zip.file(p).async("string"),"application/xml"),save=(p,d)=>zip.file(p,ser.serializeToString(d));
 const slides=new Map();for(let i=1;i<=16;i++)slides.set(i,await parse("ppt/slides/slide"+i+".xml"));
 const shape=(i,id)=>{const c=all(slides.get(i),"p:cNvPr").find(x=>x.getAttribute("id")===String(id));if(!c)throw Error("Missing template shape "+i+"/"+id);return c.parentNode.parentNode;};
 const write=(n,value)=>{const ts=all(n,"a:t");if(!ts.length)throw Error("Missing text run");ts[0].textContent=String(value);for(const t of ts.slice(1))t.textContent="";};
 function paras(n,values){
   const body=all(n,"p:txBody")[0]||all(n,"a:txBody")[0],old=children(body).filter(p=>p.nodeName==="a:p");
   if(!old.length)throw Error("Missing text paragraphs");
   for(const p of old)remove(p);
   values.forEach((v,i)=>{const p=old[Math.min(i,old.length-1)].cloneNode(true);write(p,v);body.appendChild(p);});
 }
 const plan=data.plan||{},project=data.project,team=data.team||[],groups=data.sections||[];
 const tasks=(data.phases||[]).map(t=>planningTask(t,team,planningWorksheet(plan.delivery_mode)));
 if(!groups.length||groups.length>4||tasks.some(t=>!groups.some(g=>g.id===t.section_id)))throw Error("Kick-off reference supports one to four phase groups. Review Manload.");
 if(!team.length)throw Error("Select team members in Manload before exporting Kick-off.");
 const customer=plan.manload_customer_name||project.client||tbc,code=plan.manload_project_code||project.id,service=plan.manload_service_name||data.brief?.service_name||project.name;
 const duration=total(groups.reduce((n,g)=>n+Number(g.duration_days||0),0)),md=total(tasks.reduce((n,t)=>n+Number(t.mandays||0),0));
 const scope=clean((planningWorksheet(plan.delivery_mode)==="offsiteSheet"?plan.offsite_scope:plan.onsite_scope)||data.brief?.project_scope||project.scope_of_work)||tbc;
 // The client logo is not available in the project data. Use its name inside the same original image slot.
 const logo=createCanvas(1500,530),lc=logo.getContext("2d");lc.fillStyle="#30343B";lc.textAlign="center";lc.textBaseline="middle";lc.font="bold 180px Arial";lc.fillText(customer,750,230,1450);lc.font="100px Arial";lc.fillText(code,750,400,1450);
 zip.file("ppt/media/image4.png",logo.toBuffer("image/png"));
 // Preserve the reference's two-column layout in editable native PowerPoint shapes.
 // Do not use space/tab padding or Thai distributed alignment for English content.
 const s4=shape(4,35),p4=all(s4,"a:p"),doc4=slides.get(4);
 const make=t=>doc4.createElementNS(A,t);
 const originalXfrm=all(s4,"a:xfrm")[0],off=all(originalXfrm,"a:off")[0],ext=all(originalXfrm,"a:ext")[0];
 const x=Number(off.getAttribute("x")),y=Number(off.getAttribute("y")),w=Number(ext.getAttribute("cx")),h=Number(ext.getAttribute("cy"));
 const leftW=3700000,gap=80000,rightW=w-leftW-gap;
 const objective="ISO 27001:2022 defines guidelines and requirements for establishing and improving an Information Security Management System (ISMS) to protect data, reduce risks and ensure confidence for organizations.";
 // Preserve explicit source bullets; otherwise split prose into sentences without breaking wrapped words.
 const normalized=scope.replace(/\r/g,"").trim();
 const explicitBullets=/(?:^|\n)\s*[-•]\s+/.test(normalized);
 let sowLines=explicitBullets?normalized.split(/\n(?=\s*[-•]\s+)/).map(v=>v.replace(/^\s*[-•]\s*/,"").replace(/\s+/g," ").trim()).filter(Boolean):normalized.replace(/\s+/g," ").split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean);
 // Structured values are added only when they are not already stated in the SOW.
 const scopeLower=scope.toLowerCase();
 if(!/\b(?:\d+\s*(?:st|nd|rd|th)?\s*(?:certification|cert\b)|first certification|recertification|re-certification|certification type)\b/i.test(scope))sowLines.push("Certification type: "+tbc);
 const department=clean(plan.in_scope_departments),headcount=plan.in_scope_headcount;
 if(department&&!/\bdepartments?\b/i.test(scope))sowLines.push("Departments: "+department);
 if(headcount!==null&&headcount!==undefined&&headcount!==""&&!/\b(?:people|ppl|headcount|personnel|employees|staff)\b/i.test(scope))sowLines.push("People within scope: "+headcount);
 if(clean(plan.primary_storage)&&!/\b(?:storage|saas)\b/i.test(scope))sowLines.push("Primary Storage: "+clean(plan.primary_storage));
 if(clean(plan.third_parties)&&!scopeLower.includes(clean(plan.third_parties).toLowerCase()))sowLines.push("3rd parties: "+clean(plan.third_parties));
 else if(!clean(plan.third_parties)&&!/\b(?:third[- ]parties|3rd parties|third[- ]party)\b/i.test(scope))sowLines.push("3rd parties: "+tbc);
 if(clean(plan.communications_language)&&!/\b(?:comms|communications?)\b/i.test(scope))sowLines.push("Communications: "+clean(plan.communications_language));
 if(clean(plan.document_language)&&!/\b(?:documents?|doc)\b/i.test(scope))sowLines.push("Documents: "+clean(plan.document_language));
 const rows4=[{label:"Objective:",lines:[objective]},{label:"Service Name:",lines:[service]},{label:"SOW:",lines:sowLines.map(v=>"- "+v)},{label:"Duration:",lines:[duration+" Days"]},{label:"Man-days:",lines:[md+" Man-days"]}];
 // Calculate available vertical space using the original textbox geometry and explicit wrapping.
 const measure=createCanvas(1,1).getContext("2d");
 function layoutAt(font){
   measure.font="bold "+font+"px Calibri";
   const limit=rightW/12700-18;
   const wrap=v=>{const lines=[];let line="";for(const word of String(v).split(/\s+/)){if(line&&measure.measureText(line+" "+word).width>limit){lines.push(line);line=word;}else line+=(line?" ":"")+word;}if(line)lines.push(line);return lines;};
   const lineH=font*1.45*12700;
   const items=rows4.map(r=>({...r,wrapped:r.lines.flatMap(wrap)}));
   return {font,lineH,items,height:items.reduce((n,r)=>n+Math.max(1,r.wrapped.length)*lineH+65000,0)};
 }
 let layout=layoutAt(24);for(let font=23;layout.height>h-200000&&font>=16;font--)layout=layoutAt(font);
 if(layout.height>h-200000)throw Error("Scope of Work is too long for the original Kick-off slide. Shorten the presentation scope without removing source details.");
 let nextId=Math.max(...all(doc4,"p:cNvPr").map(n=>Number(n.getAttribute("id"))))+1;
 const parent=s4.parentNode;
 function addScopeShape(label,lines,sx,sy,sw,sh,isLabel){
   const node=s4.cloneNode(true),nv=all(node,"p:cNvPr")[0];nv.setAttribute("id",String(nextId++));nv.setAttribute("name","Scope "+label+(isLabel?" label":" value"));
   const tr=all(node,"a:xfrm")[0],o=all(tr,"a:off")[0],e=all(tr,"a:ext")[0];
   o.setAttribute("x",String(Math.round(sx)));o.setAttribute("y",String(Math.round(sy)));e.setAttribute("cx",String(Math.round(sw)));e.setAttribute("cy",String(Math.round(sh)));
   const tb=all(node,"p:txBody")[0],bp=all(tb,"a:bodyPr")[0];
   for(const k of ["lIns","rIns","tIns","bIns"])bp.setAttribute(k,"0");bp.setAttribute("wrap","none");
   for(const el of children(bp))remove(el);bp.appendChild(make("a:noAutofit"));
   for(const pp of children(tb).filter(n=>n.nodeName==="a:p"))remove(pp);
   for(const line of lines){
     const pp=p4[0].cloneNode(true),pr=all(pp,"a:pPr")[0];pr.setAttribute("algn","l");
     const spacing=all(pr,"a:spcPct")[0];spacing.setAttribute("val","132000");
     const rs=children(pp).filter(n=>n.nodeName==="a:r"),r=rs[isLabel?0:1].cloneNode(true);
     for(const el of children(pp))if(el!==pr)remove(el);
     all(r,"a:rPr")[0].setAttribute("sz",String(layout.font*100));all(r,"a:t")[0].textContent=line;pp.appendChild(r);tb.appendChild(pp);
   }
   parent.insertBefore(node,s4);
 }
 let top=y+80000;
 for(const r of layout.items){
   const rowH=Math.max(1,r.wrapped.length)*layout.lineH+65000;
   addScopeShape(r.label,[r.label],x+120000,top,leftW-120000,layout.lineH,true);
   r.wrapped.forEach((line,i)=>addScopeShape(r.label+" "+(i+1),[line],x+leftW+gap,top+i*layout.lineH,rightW-130000,layout.lineH,false));
   top+=rowH;
 }
 remove(s4);
 const noteText=new Map([[1,"Welcome to the project kick-off for "+customer+". Project: "+code+". Service: "+service+"."],[4,"Scope: "+scope+"\n"+sowLines.join("\n")+"\nPlanned duration: "+duration+" days. Planned effort: "+md+" man-days."]]);
 const fig=gantt(groups,tasks,customer,service);
 async function replacePicture(i,id,oldTarget,newTarget,figure){
   const p=shape(i,id),relPath="ppt/slides/_rels/slide"+i+".xml.rels",rel=await parse(relPath);
   const embed=all(p,"a:blip")[0].getAttribute("r:embed"),r=all(rel,"Relationship").find(x=>x.getAttribute("Id")===embed);
   r.setAttribute("Target","../media/"+newTarget);save(relPath,rel);zip.file("ppt/media/"+newTarget,figure.bytes);if(oldTarget!==newTarget)zip.remove("ppt/media/"+oldTarget);
   const xfrm=all(p,"a:xfrm")[0],ext=all(xfrm,"a:ext")[0],off=all(xfrm,"a:off")[0];
   const w=Number(ext.getAttribute("cx")),h=Number(ext.getAttribute("cy")),scale=Math.min(w/figure.width,h/figure.height);
   const nw=Math.round(figure.width*scale),nh=Math.round(figure.height*scale);
   off.setAttribute("x",String(Number(off.getAttribute("x"))+(w-nw)/2|0));off.setAttribute("y",String(Number(off.getAttribute("y"))+(h-nh)/2|0));ext.setAttribute("cx",String(nw));ext.setAttribute("cy",String(nh));
 }
 await replacePicture(5,7,"image11.emf","kickoff-timeline.png",fig);
 all(shape(5,7),"p:cNvPr")[0].setAttribute("descr",tasks.map(t=>t.phase_code+" "+t.phase_name+": "+fmt(t.start_date)+" to "+fmt(t.end_date)).join("; "));
 write(shape(5,11),"Remark: This timeline is tentative and subject to change as appropriate.");
 noteText.set(5,groups.map(g=>g.section_name+": "+tasks.filter(t=>t.section_id===g.id).map(t=>t.phase_code+" "+t.phase_name+" ("+fmt(t.start_date)+" to "+fmt(t.end_date)+")").join("; ")).join("\n")+"\nDates are tentative.");
 const descriptions=[];
 for(let i=6;i<=10;i++)for(const p of all(shape(i,63),"a:p")){const t=text(p),pos=t.indexOf(": ");if(pos>0)descriptions.push({name:t.slice(0,pos),description:t.slice(pos+2).trim()});}
 function desc(t){const k=key(t.phase_name),match=descriptions.find(d=>key(d.name)===k)||descriptions.find(d=>key(d.name).length>10&&(k.startsWith(key(d.name))||key(d.name).startsWith(k)));return match?(key(t.phase_name)==="kickoffmeeting"?"Organizing a meeting to present and initiate the project, including an explanation of the project details.":match.description.replace("asset management system scope","information security management system scope")):"";}
 const buckets=[groups[0],groups[1],groups[2],groups[2],groups[3]];
 for(let i=6;i<=10;i++){
   const g=buckets[i-6],items=g?tasks.filter(t=>t.section_id===g.id):[];
   const split=i===8?items.slice(0,Math.ceil(items.length/2)):i===9?items.slice(Math.ceil(items.length/2)):items;
   const box=shape(i,63),orig=all(box,"a:p"),body=all(box,"p:txBody")[0];
   for(const p of orig)remove(p);
   for(const [j,t] of split.entries()){
     const p=orig[Math.min(j,orig.length-1)].cloneNode(true),runs=all(p,"a:t");
     runs[0].textContent=clean(t.phase_name)+(desc(t)?": ":"");if(runs.length>1)runs[1].textContent=desc(t)||"";
     for(const r of runs.slice(2))r.textContent="";
     body.appendChild(p);
   }
   if(!split.length){const p=orig[0].cloneNode(true);write(p,g?"No additional activities.":"Not in project scope.");body.appendChild(p);}
   const arrow=all(slides.get(i),"p:sp").find(n=>/^Phase \d$/.test(text(n).trim()));if(arrow)write(arrow,g?.section_name||"Not in scope");
   noteText.set(i,split.map(t=>t.phase_code+" "+t.phase_name+(desc(t)?": "+desc(t):"")).join("\n")||"No additional planned activities.");
 }
 // Delivery commitments must not be inferred from sample deadlines or payment terms.
 const table11=all(shape(11,21),"a:tbl")[0],rows11=all(table11,"a:tr");
 for(let j=1;j<rows11.length;j++){
   const cells=all(rows11[j],"a:tc"),g=groups[j-1];
   write(cells[0],g?.section_name||"Not in scope");
   const ts=g?tasks.filter(t=>t.section_id===g.id):[];
   const proposed=[];
   for(const t of ts){
     const k=key(t.phase_name);
     if(k==="kickoffmeeting")proposed.push("Project Kick-off Presentation & Project Plan");
     else if(k==="gapassessment")proposed.push("Report on the organization's compliance with international standards (Gap Analysis Report).");
     else if(k.includes("riskworkshop"))proposed.push("Risk Assessment and Risk Treatment Report.");
     else if(k.includes("businesscontinuityplan"))proposed.push("Documents for preparing a business continuity plan (Business Continuity Plan: BCP).");
     else if(k.includes("internalauditreport"))proposed.push("Internal Audit Report according to ISO/IEC 27001:2022 standards.");
     else if(k==="managementreview")proposed.push("Report on the meeting results (Management Meeting Minutes).");
     else if(k.includes("correctiveactionexternal"))proposed.push("Report on non-conformities (Corrective Action) (if any).");
   }
   paras(cells[1],g?proposed.length?proposed:[tbc]:["Not applicable"]);
   write(cells[2],g?tbc:"");
 }
 if(clean(plan.deliverables)){
   // The saved project-wide text is authoritative but has no reliable phase mapping.
   // Keep it explicitly separate rather than inventing phase-level contractual assignments.
   for(let j=1;j<rows11.length;j++){
     const cells=all(rows11[j],"a:tc");paras(cells[1],[j===1?"Recorded project-wide deliverables: "+clean(plan.deliverables):"Phase allocation to be confirmed."]);
   }
 }
 write(shape(11,35),"***Proposed deliverables; agreed outputs and delivery conditions to be confirmed.");
 noteText.set(11,clean(plan.deliverables)||"Proposed outputs are based on the saved activities. Confirm agreed deliverables and delivery conditions before issue.");
 const org=organizationFigure(team.map(m=>({label:m.role_title,value:m.display_name})));
 await replacePicture(13,12,"image14.png","kickoff-organization.png",org);
 all(shape(13,12),"p:cNvPr")[0].setAttribute("descr",team.map(m=>m.role_title+": "+m.display_name).join("; "));
 noteText.set(13,"Assigned project team: "+team.map(m=>m.role_title+": "+m.display_name).join("; ")+". Confirm reporting lines and point of contact.");
 const table14=all(shape(14,46),"a:tbl")[0],rows14=all(table14,"a:tr");
 // Use template contact data only for the same selected person; unverified details are marked.
 const contacts=new Map(rows14.slice(1).map(row=>{const v=all(row,"a:tc").map(text);return [key(v[1]),v];}));
 for(const row of rows14.slice(1))remove(row);
 const contactKey=n=>key(clean(n).replace(/\(JB\)/ig,""));
 for(const [i,m] of team.entries()){
   const row=rows14[1+i%(rows14.length-1)].cloneNode(true),cells=all(row,"a:tc"),matched=contacts.get(contactKey(m.display_name));
   const explicit=key(plan.proposal_contact_name)===key(m.display_name);
   // The reference contact table is a historical source, not verified current contact data.
   const values=[m.role_title,m.display_name,explicit&&plan.proposal_contact_phone?plan.proposal_contact_phone:matched?.[2]?matched[2]+" (verify)":tbc,explicit&&plan.proposal_contact_email?plan.proposal_contact_email:matched?.[3]?matched[3]+" (verify)":tbc];
   cells.forEach((c,j)=>write(c,values[j]));table14.appendChild(row);
 }
 noteText.set(14,"Confirm the contact details and preferred communication channels with the project team. Reference contact details are marked for verification.");
 write(shape(15,18),"ECQ will confirm the document and evidence upload site for this project. We kindly request the list of email addresses to grant access.");
 noteText.set(15,"Confirm the evidence upload site and authorized stakeholder email addresses before granting access.");
 for(const [i,d] of slides)save("ppt/slides/slide"+i+".xml",d);
 for(const [i,v] of noteText){const p="ppt/notesSlides/notesSlide"+i+".xml",d=await parse(p);const box=all(d,"p:sp").find(s=>all(s,"p:ph").some(ph=>ph.getAttribute("type")==="body"));if(box)paras(box,[v]);save(p,d);}
 // Remove stale customer custom XML and thumbnail, including their relationship entries.
 for(const p of Object.keys(zip.files).filter(n=>n.endsWith(".rels"))){const d=await parse(p);let dirty=false;for(const r of children(d.documentElement)){if(/\/(customXml|thumbnail)$/.test(r.getAttribute("Type"))){remove(r);dirty=true;}}if(dirty)save(p,d);}
 for(const n of Object.keys(zip.files))if(n.startsWith("customXml/")||n.startsWith("docProps/thumbnail"))zip.remove(n);
 const ct=await parse("[Content_Types].xml");for(const n of children(ct.documentElement))if(n.nodeName==="Override"&&!zip.file(n.getAttribute("PartName").slice(1)))remove(n);save("[Content_Types].xml",ct);
 const core=await parse("docProps/core.xml");for(const n of children(core.documentElement)){if(n.localName==="title")n.textContent="Project Kick-off - "+code;else if(["subject","description","keywords","lastModifiedBy","creator"].includes(n.localName))n.textContent="SC Control Center";}save("docProps/core.xml",core);
 for(const name of Object.keys(zip.files).filter(n=>n.endsWith(".rels"))){
   const doc=await parse(name),base=name==="_rels/.rels"?"":path.posix.dirname(name).replace(/\/_rels$/,"");
   for(const r of children(doc.documentElement)){
     if(r.getAttribute("TargetMode")==="External")continue;
     const target=r.getAttribute("Target"),dest=path.posix.normalize(path.posix.join(base,target)).replace(/^\//,"");
     if(!zip.file(dest))throw Error("Broken Kick-off relationship: "+dest);
   }
 }
 return zip.generateAsync({type:"nodebuffer",compression:"DEFLATE"});
}
