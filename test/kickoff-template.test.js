import test from "node:test";
import assert from "node:assert/strict";
import JSZip from "jszip";
import {DOMParser} from "@xmldom/xmldom";
import {exportKickoffTemplate} from "../server/kickoff-template.js";
test("Kick-off preserves 16 source slides and replaces customer scope, schedule, team, notes and sample commitments",async()=>{
 const buffer=await exportKickoffTemplate({project:{id:"TEST-KICK",client:"Example Customer",name:"ISO service"},plan:{manload_customer_name:"New client",manload_service_name:"ISO/IEC 27001:2022 Implement and Certification",onsite_scope:"8 departments and 40 people",delivery_mode:"Onsite"},brief:{},sections:[{id:1,section_name:"Phase 1",duration_days:5}],phases:[{id:1,section_id:1,phase_code:"A1",phase_name:"Kick off meeting",start_date:"2026-12-01",end_date:"2026-12-01",mandays:1,onsite_days:1,offsite_days:0,member_allocations:"{}"}],team:[{id:1,display_name:"New staff",role_title:"Project Manager"}]});
 const z=await JSZip.loadAsync(buffer,{checkCRC32:true});
 assert.equal(Object.keys(z.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).length,16);
 const xml=async n=>z.file(n).async("string");
 const combined=(await Promise.all(Object.keys(z.files).filter(n=>/^ppt\/(slides|notesSlides)\/[^/]+\.xml$/.test(n)).map(xml))).join(" ");
 assert.doesNotMatch(combined,/Empyrion|SimplePay|Cyrus Lok|Within 90|mid-October/);
 assert.match(combined,/8 departments and 40 people/);assert.match(combined,/New staff/);
 assert.match(combined,/TEST-KICK/);assert.ok(z.file("ppt/media/kickoff-timeline.png"));assert.ok(z.file("ppt/media/kickoff-organization.png"));
 assert.equal(z.file("ppt/media/image11.emf"),null);assert.equal(z.file("ppt/media/image14.png"),null);
 assert.match(await xml("ppt/slides/slide11.xml"),/TO BE CONFIRMED/);
});

test("Scope slide keeps aligned editable labels and complete scope without sample values",async()=>{
 const scope="Implement ISO/IEC 27001:2022 for 8 departments and 40 people. The project requires stakeholder coordination, gap assessment, risk assessment workshops, ISMS policy drafting and independent internal audit. Primary storage is cloud SaaS. Communications and documents are in English.";
 const buffer=await exportKickoffTemplate({project:{id:"TEST-LAYOUT",client:"New client",name:"ISO"},plan:{onsite_scope:scope,delivery_mode:"Onsite",in_scope_headcount:40,in_scope_departments:"8 departments",primary_storage:"cloud SaaS",document_language:"English"},sections:[{id:1,section_name:"Phase 1",duration_days:30}],phases:[{id:1,section_id:1,phase_code:"A1",phase_name:"Kick off meeting",start_date:"2026-12-01",end_date:"2026-12-01",mandays:1,onsite_days:1,offsite_days:0,member_allocations:"{}"}],team:[{id:1,display_name:"New staff",role_title:"Project Manager"}]});
 const z=await JSZip.loadAsync(buffer,{checkCRC32:true}),d=new DOMParser().parseFromString(await z.file("ppt/slides/slide4.xml").async("string"),"application/xml");
 const shapes=Array.from(d.getElementsByTagName("p:sp")).filter(s=>s.getElementsByTagName("p:cNvPr")[0]?.getAttribute("name").startsWith("Scope "));
 const labels=shapes.filter(s=>s.getElementsByTagName("p:cNvPr")[0].getAttribute("name").endsWith(" label"));
 const values=shapes.filter(s=>!labels.includes(s));
 assert.equal(labels.length,5);
 const x=s=>s.getElementsByTagName("a:off")[0].getAttribute("x");
 assert.equal(new Set(labels.map(x)).size,1);assert.equal(new Set(values.map(x)).size,1);assert.notEqual(x(labels[0]),x(values[0]));
 const intervals=values.map(s=>{const y=Number(s.getElementsByTagName("a:off")[0].getAttribute("y")),h=Number(s.getElementsByTagName("a:ext")[0].getAttribute("cy"));return [y,y+h];}).sort((a,b)=>a[0]-b[0]);
 for(let i=1;i<intervals.length;i++)assert.ok(intervals[i][0]>=intervals[i-1][1]-1);
 const t=values.flatMap(s=>Array.from(s.getElementsByTagName("a:t")).map(n=>n.textContent)).join(" ");
 assert.ok(t.includes(scope.replace(/\. /g,". - "))||scope.split(/(?<=[.!?])\s+/).every(v=>t.includes(v)));
 assert.match(t,/Certification type: \[TO BE CONFIRMED\]/);assert.match(t,/3rd parties: \[TO BE CONFIRMED\]/);
 assert.doesNotMatch(t,/13 departments|16 people|SimplePay/);
});
