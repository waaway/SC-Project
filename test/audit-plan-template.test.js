import test from "node:test";
import assert from "node:assert/strict";
import JSZip from "jszip";
import {DOMParser} from "@xmldom/xmldom";
import {auditPlanInputs,exportAuditPlanTemplate} from "../server/audit-plan-template.js";
const data={project:{id:"TEST-AUDIT",client:"Fixture Client",scope_of_work:"Cloud scope"},plan:{delivery_mode:"Onsite",in_scope_departments:"8 departments",in_scope_headcount:40},client:{registered_address:"Verified address"},brief:{},team:[{id:1,display_name:"Assigned Person",role_title:"Consultant"},{id:2,display_name:"Not Assigned",role_title:"Internal Auditor"}],phases:[{phase_name:"Internal Audit Workshop",start_date:"2027-03-15",end_date:"2027-03-15"},{phase_name:"Internal Audit",phase_code:"C2",start_date:"2027-03-25",end_date:"2027-03-30",member_allocations:JSON.stringify({onsiteSheet:{1:{offsiteDays:4}}})}]};
test("Internal Audit uses C2 dates and selected worksheet allocation only",()=>{
 const a=auditPlanInputs(data);assert.deepEqual(a.dates,["2027-03-25","2027-03-26","2027-03-29","2027-03-30"]);assert.equal(a.mode,"Remote");assert.deepEqual(a.assigned.map(m=>m.name),["Assigned Person"]);
});
test("Audit plan source template replaces client and header, and schedules one table per workday",async()=>{
 const z=await JSZip.loadAsync(await exportAuditPlanTemplate(data),{checkCRC32:true});
 const read=async p=>new DOMParser().parseFromString(await z.file(p).async("string"),"application/xml");
 const d=await read("word/document.xml"),h=await read("word/header1.xml");
 const text=n=>Array.from(n.getElementsByTagName("w:t")).map(x=>x.textContent).join("");
 assert.match(text(h),/TEST-AUDIT/);assert.doesNotMatch(text(h),/SC202512-03-ECQSG/);
 const body=text(d);assert.match(body,/Fixture Client/);assert.match(body,/4 Working Days Remote audit/);assert.match(body,/Day 4.*30 March 2027/);assert.match(body,/Assigned Person/);assert.doesNotMatch(body,/Empyrion Digital|Not Assigned|Prame Srirungthum|27 July 2026/i);assert.equal(d.getElementsByTagName("w:tbl").length,7);
});
