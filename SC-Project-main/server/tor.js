const digits=text=>text.replace(/[๐-๙]/g,d=>String(d.charCodeAt(0)-0xe50)).replace(/(?<=\d)[,．](?=\d\.)/g,".");
const scopeTitle=/รายละเอียดของขอบเขตงาน|ขอบเขต(?:การดำเนินงาน|ของงาน|งาน|การให้บริการ)|scope of (?:work|services)|technical requirements|statement of work|ข้อกำหนดทางเทคนิค/i;
const stopTitle=/^(?:ระยะเวลา|การส่งมอบ|คุณสมบัติ|การชำระ|งบประมาณ|หลักฐาน|payment|duration|deliverables|milestones|eligibility)/i;
const deadline=/(?:ภายใน(?:ระยะเวลา|กำหนด)?|within|by day|due in|due)\s*(\d+)\s*(วันทำการ|วัน|เดือน|(?:calendar |working |business )?days?|months?)?/gi;

export function chunks(items,weight,max){
  const groups=[];
  let size=0;
  for(const item of items){
    const n=weight(item);
    if(n>max)throw Error("A TOR section exceeds the context budget. Split it before retrying.");
    if(!groups.length||size+n>max){groups.push([]);size=0;}
    groups.at(-1).push(item);
    size+=n;
  }
  return groups;
}

function deliveries(pages){
  const results=[];
  for(const [index,{page,text}] of pages.entries()){
    const ranges=Array.from(text.matchAll(/(?:ข้อ|clauses?)\s*(\d+(?:\.\d+)+)\s*[-–]\s*(\d+(?:\.\d+)+)/gi));
    const dates=Array.from(text.matchAll(deadline)).filter(m=>m[2]||/day/i.test(m[0]));
    const groups=text.split(/\n(?=1\.\s)/).filter(x=>/^1\.\s/.test(x));
    if(ranges.length && ranges.length===dates.length && /ส่งมอบ|งวด|deliver(?:y|ables)|milestones?/i.test(text)){
      ranges.forEach((r,i)=>results.push({page,due:dates[i][1]+" "+dates[i][2],range:r.slice(1),items:(groups[i]||"").split(/\nข้อ\s*\d/)[0]}));
      const continuation=pages[index+1]?.text?.split(/\n\d+\.\s+(?:การตรวจรับ|เงื่อนไข|ค่าปรับ|payment)/i)[0]||"";
      const last=results.at(-1);
      const numbers=Array.from(last.items.matchAll(/^(\d+)\.\s/gm),m=>+m[1]);
      const next=continuation.match(/^(\d+)\.\s/m);
      if(next&&+next[1]===numbers.at(-1)+1)last.items+="\n"+continuation.slice(next.index);
      continue;
    }
    for(const d of dates){
      const before=text.slice(0,d.index).split("\n").at(-1);
      if(!/งวดที่|milestone|deliverable|ส่งมอบงาน|delivery/i.test(before)||/ชำระ|จ่ายเงิน|payment/i.test(before))continue;
      const items=text.slice(d.index).split(/\n(?=(?:[\d.]+\s+)?(?:งวดที่|milestone|deliverable\s+\d|[\d]+\.\s+))/i)[0];
      const refs=Array.from(items.matchAll(/(?:ข้อ|clause)\s*(\d+(?:\.\d+)*)/gi),m=>m[1]);
      results.push({page,due:d[1]+" "+(d[2]||"days"),items:before+items,refs});
    }
  }
  return results;
}

function matches(id,m){
  if(m.range){
    const [from,to]=m.range.map(n=>n.split("."));
    const parts=id.split(".");
    const index=from.length-1;
    return from.slice(0,index).every((n,i)=>parts[i]===n&&to[i]===n)&&+parts[index]>=+from[index]&&+parts[index]<=+to[index];
  }
  return m.refs.some(r=>id===r||id.startsWith(r+"."));
}

export function parseTor(source){
  const pages=[];
  let page=0;
  for(const line of source.split(/\r?\n/)){
    const marker=line.match(/^\[TOR page (\d+)\]$/);
    if(marker){page=+marker[1];pages.push({page,text:""});continue;}
    if(!pages.length)pages.push({page,text:""});
    pages.at(-1).text+=digits(line.trim())+"\n";
  }
  const normalized=pages.map(p=>p.text).join("\n");
  const standards=[...new Set(Array.from(normalized.matchAll(/\bISO\s*(?:\/?\s*I?E?C\s*)?(\d{4,5}(?:-\d+)?)/gi),m=>"ISO "+m[1]))];
  const milestones=deliveries(pages);
  const lines=pages.flatMap(p=>p.text.trim().split(/\n+/).filter(Boolean).map(text=>({page:p.page,text})));
  const headings=lines.map((l,i)=>({i,match:l.text.match(/^(?:section\s+|ข้อ\s*)?(\d+)[.)]?\s+(.+)/i)}))
    .filter(h=>h.match&&scopeTitle.test(h.match[2])&&lines.slice(h.i+1,h.i+18).some(l=>l.text.startsWith(h.match[1]+".")));
  // Exclude repeated page headers without matching any customer's name.
  const headers=new Map();
  for(const p of pages){
    for(const h of p.text.split("\n").slice(0,3))if(h.length>12)headers.set(h,(headers.get(h)||0)+1);
  }
  const clauses=[];
  const seen=new Set();
  let root="",current;
  for(const [i,line] of lines.entries()){
    const heading=headings.find(h=>h.i===i);
    if(heading){root=heading.match[1];current=null;continue;}
    const major=line.text.match(/^(\d+)[.)]\s+(.+)/);
    if(root&&major&&major[1]!==root&&(+major[1]===+root+1||stopTitle.test(major[2]))){root="";current=null;}
    if(headings.length&&!root)continue;
    const m=line.text.match(/^(\d+(?:\.\d+)+)\.?\s+(.+)/);
    if(m&&(!root||m[1].startsWith(root+"."))&&!seen.has(m[1])){
      current={id:m[1],page:line.page,text:m[2],line:i+1};
      clauses.push(current);seen.add(m[1]);continue;
    }
    if(current&&!(headers.get(line.text)>1)&&!/^(-\d+-|ลงชื่อ|ประธานกรรมการ|กรรมการ)/i.test(line.text))current.text+=" "+line.text;
  }
  // Free-form TORs can also use single-level lists instead of decimal clauses.
  if(!headings.length){
    const sections=[];
    let active=false, last;
    for(const [i,l] of lines.entries()){
      const label=l.text.replace(/^(?:section\s+)?(?:[A-Z]|\d+)[.:)]?\s+/i,"");
      if(scopeTitle.test(label)&&label.length<90){active=true;last=null;continue;}
      if(stopTitle.test(label)){active=false;last=null;continue;}
      if(!active)continue;
      const entry=l.text.match(/^(?:[-•*–▪]|\(?(\d+(?:\.\d+)*|[a-z])\s*[.)])\s*(.+)/i);
      if(entry){
        last={id:entry[1]||"Item "+(sections.length+1),line:i+1,page:l.page,text:entry[2]};
        sections.push(last);
      }else if(last)last.text+=" "+l.text;
    }
    if(sections.length&&!clauses.length){
      const ids=new Set();
      for(const c of sections){
        if(ids.has(c.id))c.id+=" at line "+c.line;
        ids.add(c.id);clauses.push(c);
      }
    }
  }
  if(clauses.length>500)throw Error("More than 500 clause entries. Split the TOR into smaller scopes.");
  const leaves=clauses.filter(c=>!clauses.some(x=>x.id.startsWith(c.id+".")));
  // Preserve an OCR ambiguity instead of silently inferring a contractual date.
  for(const m of milestones){
    m.unknownRefs=(m.refs||[]).filter(id=>!seen.has(id));
  }
  for(const c of leaves)c.due=milestones.filter(m=>matches(c.id,m)).map(m=>m.due);
  const constraints=lines.filter((l,i)=>/ภายใน(?:ระยะเวลา|กำหนด)?\s*\d+\s*(?:วัน|เดือน)|within \d+ .*days/i.test(l.text)&&
    (clauses.some(c=>c.line<=i+1&&i+1<c.line+4)||/ภายในกำหนด|ระยะเวลา|duration|kick.?off|project plan/i.test(lines.slice(Math.max(0,i-2),i+1).map(l=>l.text).join(" ")))).map(l=>l);
  const duration=lines.find((l,i)=>/(?:ภายใน(?:กำหนด|ระยะเวลา)?|within|duration[: ]*)\s*\d+\s*(?:วัน|เดือน|(?:calendar )?days?|months?)/i.test(l.text)&&/^(?:\d+[.)]?\s*)?(?:ระยะเวลา(?:การ)?ดำเนิน|project duration|duration of work|contract duration)/im.test(lines.slice(Math.max(0,i-2),i+1).map(l=>l.text).join("\n")));
  return {pages,lines,standards,milestones,clauses,leaves,constraints,duration,structured:!!headings.length};
}

export function auditTor(tor,phases){
  const tasks=phases.flatMap(p=>p.tasks);
  const matrix=tor.clauses.map(c=>({...c,tasks:tasks.filter(t=>[...(t.refs||[]),...(t.alsoCovers||[])].some(r=>r===c.id||r.startsWith(c.id+"."))).map(t=>t.code)}));
  const unassigned=matrix.filter(c=>!c.tasks.length).map(c=>c.id);
  const standardsEvidence=tor.standards.map(name=>{
    const number=name.split(" ")[1];
    const refs=matrix.filter(c=>c.text.includes(number)).map(c=>c.id);
    return {name,refs};
  });
  return {effortReview:tor.effortReview,standardsEvidence,duration:tor.duration,pages:tor.pages.length,standards:tor.standards,milestones:tor.milestones,constraints:tor.constraints,
    unassigned,matrix,undated:tor.leaves.filter(c=>!c.due.length).map(c=>c.id)};
}

export function torReviewWarnings(coverage,phases){
  const warnings=[];
  const tasks=phases.flatMap(p=>p.tasks);
  if(coverage.standards.length>1)warnings.push("Check each standard against its clauses. Distinguish project deliverables from team credentials and avoid counting shared activities twice.");
  for(const m of coverage.milestones){
    if(m.unknownRefs?.length)warnings.push("Check the original delivery references on page "+m.page+" · "+m.unknownRefs.join(", "));
  }
  for(const t of tasks){
    const durations=[...t.quote.matchAll(/(\d+(?:\.\d+)?)\s*(?:ชั่วโมง|hours?\b)/gi)];
    if(durations.length)warnings.push(t.code+" · Verify training or service hours against "+t.days+" MD. Confirm session length, staffing, preparation and reporting.");
  }
  return warnings;
}
