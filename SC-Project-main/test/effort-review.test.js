import test from "node:test";
import assert from "node:assert/strict";
import {reviewEffort,trainingHours,checkTorEffort} from "../server/llm/effort-review.js";
import {auditTor} from "../server/tor.js";

function task(id,description,quote=description,days=2,due=["90 days"]){
  return {refs:[id],description,quote:"p.1 Clause "+id+" "+quote,days,onsite:days,offsite:0,due,reason:"Delivery only",role:"Consultant"};
}
const session="อบรม จำนวน 1 หลักสูตร ระยะเวลาไม่น้อยกว่า 3 ชั่วโมง ";
test("four 3-hour deliveries use 1.5 MD and keep the old amount visible",()=>{
  const {kept,report}=reviewEffort([task("8.3","Four training workshops",session.repeat(4),4)]);
  assert.equal(report.before,4);
  assert.equal(report.after,1.5);
  assert.equal(kept[0].onsite,1.5);
  assert.equal(kept[0].offsite,0);
  assert.match(kept[0].reason,/12 contact hours/);
});
test("keep preparation or explicit extra effort, do not assume participant hours are trainer time",()=>{
  const t=task("1","Training","Training 3 hours",2);
  t.reason="Prepare material, travel and deliver class";
  const {report}=reviewEffort([t]);
  assert.equal(report.after,2);
  assert.ok(report.flags.length);
  assert.ok(trainingHours("Training 3 sessions 4 hours").ambiguous);
  assert.ok(trainingHours("Training 3-4 hours").ambiguous);
  assert.equal(trainingHours("Service availability 24 hours"),null);
});
test("a short remote session rounds up, not down",()=>{
  const t=task("1","Training","Training 5 hours",0.5);
  t.onsite=0;t.offsite=0.5;
  reviewEffort([t]);
  assert.deepEqual([t.onsite,t.offsite,t.days],[0,1,1]);
});
test("merge repeated text only once and retain traceability",()=>{
  const tasks=["6.1","6.2","6.3"].map(id=>task(id,"Policy approval"));
  const {kept,report}=reviewEffort(tasks);
  assert.equal(kept.length,1);
  assert.equal(report.after,2);
  assert.deepEqual(kept[0].alsoCovers,["6.2","6.3"]);
  const clauses=tasks.map(t=>({id:t.refs[0],text:t.quote,due:t.due}));
  const coverage=auditTor({clauses,leaves:clauses,pages:[],standards:[]},[{tasks:kept}]);
  assert.deepEqual(coverage.unassigned,[]);
});
test("similar titles, separate deadlines, and recurring courses retain their effort",()=>{
  const tasks=[task("1","Risk assessment workshop"),task("2","Risk assessment report"),task("3","Risk assessment report","Risk assessment report",2,["180 days"]),task("4","Training"),task("5","Training")];
  const {kept,report}=reviewEffort(tasks);
  assert.equal(kept.length,5);
  assert.ok(report.flags.length);
});
const proposal={id:1,coveredBy:[2,3],why:"Both selection and readiness separately budgeted"};
const details=()=>[task("2","Select certification body"),task("3","Review readiness")];
test("a model recommendation without output matches only creates a review flag",async()=>{
  const {kept,report}=await checkTorEffort(async()=>({model:"qwen3.5-9b",text:JSON.stringify({overlaps:[proposal]})}),[task("1","Consult on selection and readiness","Consult on selection and readiness",3,[]),...details()]);
  assert.equal(report.before,7);
  assert.equal(report.after,7);
  assert.equal(kept.length,3);
  assert.ok(report.flags.length);
});
test("a model suggestion cannot erase deadlines, separate standards, training, or reference itself",()=>{
  for(const source of ["Consult and deliver within 15 days","Consult ISO 27701","Consult on training delivery"]){
    const tasks=[task("1","General support",source,2,[]),...details()];
    assert.equal(reviewEffort(tasks,[proposal,{...proposal,coveredBy:[1,2]}]).kept.length,3);
  }
});
test("explicit Thai and English repetitions are added; ambiguous group totals stay manual",()=>{
  for(const t of ["อบรม 2 รุ่น รุ่นละ 3 ชั่วโมง","Training 2 groups each 3 hours","Training 2 × 3 hours"]){
    assert.deepEqual(trainingHours(t),{sessions:2,hours:6});
  }
  assert.equal(trainingHours("อบรม 2 รุ่น 3 ชั่วโมง").ambiguous,true);
});
test("every output must have a unique dated match to remove a bundled advisory estimate",()=>{
  function packageRows(){
    return [task("7.1","Network Diagram, Access Review, and Policy Drafting","Overall consulting support",3,[]),
      task("7.2","Create network diagram"),task("7.3","Access review report"),task("7.4","Draft security policy")];
  }
  const {kept,report}=reviewEffort(packageRows());
  assert.equal(report.after,6);
  assert.equal(report.before,9);
  assert.ok(kept.every(t=>t.alsoCovers.includes("7.1")));
  const missing=packageRows().slice(0,3);
  assert.equal(reviewEffort(missing).kept.length,3);
  const multiple=[...packageRows(),task("7.5","Policy drafting final sign-off")];
  assert.equal(reviewEffort(multiple).kept.length,5);
});
