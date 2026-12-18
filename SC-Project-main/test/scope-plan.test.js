import test from "node:test";
import assert from "node:assert/strict";
import { hasScopeQuantity, similarPlans, classifyScope, estimateScope, staffPlan, validatePlan } from "../server/llm/scope-plan.js";

const scope="Remote review of 3 suppliers\nVerify corrective actions";
const lines=scope.split("\n");
const roles=["Consultant"];
const activity={task:"Review suppliers",role:roles[0],onsite:0,offsite:1.5,line:1,reason:"Half a day per supplier"};
const result=(...tasks)=>({phases:[{name:"Evidence",tasks}]});

test("history only considers same service and ranks actual scope overlap",()=>{
  const a={type:"surveillance",scope,tasks:[{name:"Review",days:2}]};
  const b={...a,scope:"suppliers"};
  assert.deepEqual(similarPlans(scope,[b,{...a,type:"implementation"},a,{...a,scope:"unrelated"}],"surveillance").map(p=>p.scope),[scope,b.scope]);
});
test("Qwen effort uses the returned activities without a predetermined budget",async()=>{
  for(const days of [1.5,14,31.5]){
    const chat=async()=>({model:"qwen3.5-9b",text:JSON.stringify(result({...activity,offsite:days}))});
    const plan=await estimateScope(chat,{scope,classification:{type:"surveillance"},references:[],roles,size:"M"});
    assert.equal(plan[0].tasks[0].days,days);
    assert.equal(plan[0].tasks[0].quote,lines[0]);
    assert.equal(plan[0].durationDays,Math.ceil(days));
  }
});
test("reject invalid activities, duplicated work, unlisted roles and nonexistent evidence",()=>{
  for(const change of [{onsite:-1},{offsite:0},{offsite:0.3},{offsite:"2"},{line:99},{role:"CEO"},{reason:""}])
    assert.throws(()=>validatePlan(result({...activity,...change}),lines,roles));
  assert.throws(()=>validatePlan(result(activity,activity),lines,roles));
});
test("AI service failure and invalid replies do not produce a reference estimate",async()=>{
  for(const chat of [async()=>{throw Error("offline")},async()=>({model:"qwen3.5-9b",text:"{}"}),async()=>({model:"wrong-model",text:"{}"})]){
    await assert.rejects(classifyScope(chat,scope,"Surveillance"));
    await assert.rejects(estimateScope(chat,{scope,classification:{type:"surveillance"},references:[],roles,size:"M"}));
  }
});
test("staffing requires a matching profile and reconciles member effort",()=>{
  const plan=validatePlan(result(activity),lines,roles);
  assert.throws(()=>staffPlan(plan,[]));
  const team=staffPlan(plan,[{id:1,title:roles[0],level:3,display_name:"QA"}]);
  assert.equal(team[0].days,1.5);
  assert.equal(plan[0].tasks[0].member,"QA");
});

test("short scope accepts quantities with units",()=>{
  for(const value of ["3 แผนก\n10 คน","๓แผนก","10 people","Sites: 2","พนักงาน 10"])
    assert.ok(hasScopeQuantity(value),value);
  for(const value of ["","ISO 27001","Surveillance audit","0 คน","-1 sites","10"])
    assert.equal(hasScopeQuantity(value),false,value);
});
