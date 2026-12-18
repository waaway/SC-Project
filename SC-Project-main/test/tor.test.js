import test from "node:test";
import assert from "node:assert/strict";
import {parseTor,chunks,auditTor,torReviewWarnings} from "../server/tor.js";
import {estimateTor,workUnits,readTor} from "../server/llm/tor-plan.js";

const source = "[TOR page 1]\n๖. ขอบเขตการดำเนินงาน\n๖.๑ ทำ ISO/IEC 27001\n๖.๑.๑ วิเคราะห์ความเสี่ยง\n[ทางเลือก]\n[TOR page 2]\n๖.๑.๒ อบรม ISO 27701\n๖.๒ ตรวจ ISO/IEC 20000-1\n๗. ระยะเวลาดำเนินการ\nภายในกำหนด 150 วัน\n๘. การส่งมอบงาน\nงวดที่ ๑ ภายใน 45 วัน\n- ผล (ข้อ 6.1.1)\nงวดที่ ๒ ภายใน 150 วัน\n- อบรม (ข้อ 6.1.2)\n- ตรวจ (ข้อ 6.2)";
test("Thai scope across pages, hierarchy, standards and contract deadlines",()=>{
  const t=parseTor(source);
  assert.deepEqual(t.standards,["ISO 27001","ISO 27701","ISO 20000-1"]);
  assert.equal(t.clauses.length,4);
  assert.equal(t.leaves.length,3);
  assert.equal(t.leaves[1].page,2);
  assert.deepEqual(t.leaves.map(c=>c.due[0]),["45 วัน","150 วัน","150 วัน"]);
  assert.match(t.duration.text,/150/);
  assert.equal(workUnits(t).length,3);
  assert.deepEqual(auditTor(t,[{tasks:[{refs:["6.1.1"],code:"A1"}]}]).unassigned,["6.1.2","6.2"]);
});
test("different English numbering and milestones",()=>{
  const t=parseTor("Section 8 Scope of Work\n8.1 Deliver assessment\n8.2 Verify controls\n9. Deliverables\nMilestone 1 due in 15 working days (clause 8.1)\nMilestone 2 within 4 months (clause 8.2)");
  assert.deepEqual(t.leaves.map(c=>c.due[0]),["15 working days","4 months"]);
});
test("plain bullets and clauses outside delivery range are not silently assigned",()=>{
  const t=parseTor("Scope of services\n- Baseline review\n• Rollout\nPayment\n- Exclude");
  assert.equal(t.leaves.length,2);
  assert.equal(t.leaves[1].text,"Rollout");
  const r=parseTor("5. Scope of work\n5.1 Review\n5.10 Report\n6. Delivery\nข้อ 5.1 - 5.3\nภายใน 60 วัน");
  assert.deepEqual(r.leaves.map(c=>c.due),[["60 วัน"],[]]);
});
test("all segments reach the model, including pages beyond old cutoffs",async()=>{
  const pages=Array.from({length:7},(_,i)=>"[TOR page "+(i+1)+"]\n"+"x".repeat(6000));
  const seen=[];
  const chat=async({messages})=>{
    const data=JSON.parse(messages[0].content);
    if(Array.isArray(data))seen.push(...data.map(r=>r[0]));
    return {model:"qwen3.5-9b",text:JSON.stringify(Array.isArray(data)?{scope:"ISMS review"}:{type:"implementation",reason:"Set up ISMS"})};
  };
  await readTor(chat,pages.join("\n"),"","ISO 27001");
  assert.deepEqual(seen,[1,2,3,4,5,6,7]);
  assert.throws(()=>chunks(["long"],x=>x.length,2));
});
test("model omissions fail closed instead of reporting full coverage",async()=>{
  const tor=parseTor(source);
  await assert.rejects(estimateTor(async()=>({model:"qwen3.5-9b",text:'{"rows":[]}'}),{tor,classification:{type:"implementation"},roles:["Consultant"],references:[]}),/one row/);
});
test("partial responses retry only omitted IDs and preserve original source order",async()=>{
  const tor=parseTor(source),calls=[];
  const chat=async({messages})=>{
    const ids=JSON.parse(messages[0].content).packages.map(p=>p[0]);
    calls.push(ids);
    const rows=ids.filter(i=>calls.length>1||i!==2).reverse().map(i=>({id:i,activity:"Review "+i,onsite:1,offsite:0.5,role:"Auditor",calculation:"One workshop and a short report"}));
    return {model:"qwen3.5-9b",text:JSON.stringify({rows})};
  };
  const phases=await estimateTor(chat,{tor,classification:{type:"implementation"},roles:["Auditor"],references:[]});
  assert.deepEqual(calls,[[1,2,3],[2]]);
  assert.deepEqual(phases.flatMap(p=>p.tasks.map(t=>t.description)),["Review 1","Review 2","Review 3"]);
  assert.equal(auditTor(tor,phases).unassigned.length,0);
  assert.equal(phases[0].durationDays,2);
});
test("a clause range in narrative next to contract duration is not a delivery table",()=>{
  const t=parseTor("๔. ขอบเขตงาน\n๔.๑ งานแรก\n๔.๒ งานต่อไป\n5. ระยะเวลาดำเนินการ\nตามข้อ 4.1-4.2 ภายในกำหนด 60 วัน");
  assert.deepEqual(t.milestones,[]);
  assert.match(t.duration.text,/60/);
});
test("courses for personnel remain separate, qualification requirements share a staffing task",()=>{
  const t=parseTor("2. Scope of work\n2.1 Training for personnel\n2.1.1 Staff awareness\n2.1.2 Internal auditor training\n2.2 Required personnel\n2.2.1 Lead Auditor\n2.2.2 Consultant");
  assert.deepEqual(workUnits(t).map(u=>u.items.map(c=>c.id)),[["2.1.1"],["2.1.2"],["2.2.1","2.2.2"]]);
});
test("multi-standard review highlights hours and ambiguous OCR without single-template warnings",()=>{
  const warnings=torReviewWarnings({standards:["ISO 27001","ISO 27701"],milestones:[{unknownRefs:["123"],page:9}]},[{tasks:[{code:"A1",quote:"3 ชั่วโมง",days:2}]}]);
  assert.equal(warnings.length,3);
  assert.match(warnings.join(" "),/123/);
  assert.match(warnings.join(" "),/A1/);
  assert.doesNotMatch(warnings.join(" "),/template/);
});
