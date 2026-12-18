import React from "react";
import "./manload-estimate.css";

export default function ManloadEstimate({plan}){
  return <section className="effort-preview" aria-label="Manload preview">
    <header><strong>{plan.model} · {plan.classification.type}</strong><span>Not saved</span></header>
    <div className="effort-total"><strong>{plan.totalManDays} man-days</strong>
      <span>{plan.onsite} onsite · {plan.offsite} offsite</span>
      <span>{plan.phaseCount} tasks · {plan.sectionCount} phases</span>
    </div>
    {plan.coverage&&<TorReview coverage={plan.coverage}/>}
    <p>{plan.classification.reason}</p>
    {plan.references.length>0 && <p><b>Similar work</b> · {plan.references.map(r=>r.label+" ("+r.days+" man-days)").join(", ")}</p>}
    {plan.warnings.length>0&&<aside><b>Check before confirming</b>{plan.warnings.map((w,i)=><p key={i}>{w}</p>)}</aside>}
    <h3>Suggested team</h3>
    <p>Matched by role, profile keywords, assigned effort and level. Confirm availability.</p>
    {plan.team.map(t=><div className="effort-person" key={t.id}><b>{t.name}</b> <span>{t.role}</span> <strong>{t.days} MD</strong></div>)}
    <h3>Effort by activity</h3>
    <p>MD = man-days. Phase duration assumes sequential work rounded up to whole working days. Source lines are provided for review.</p>
    {plan.phases.map(phase=><article key={phase.name}>
      <h4>{phase.name} · {phase.durationDays} working days</h4>
      {phase.tasks.map(t=><section key={t.code}>
        <div><b>{t.code} · {t.description}</b><strong>{t.days} MD</strong></div>
        <small>{t.member} · {t.onsite} onsite / {t.offsite} offsite</small>
        {t.alsoCovers?.length>0&&<p>Also covers · {t.alsoCovers.join(", ")} (no additional MD)</p>}
        <p>{t.reason}</p><blockquote>{t.refs?"":"Scope "+t.line+" · "}{t.quote}</blockquote>
      </section>)}
    </article>)}
  </section>;
}

export function TorReview({coverage}){
  return <div className="tor-summary">
      <h3>TOR review · {coverage.pages} {coverage.pages===1?"source block":"pages"}</h3>
      {coverage.effortReview&&<div className="effort-check">
        <b>Effort review · {coverage.effortReview.before} → {coverage.effortReview.after} MD</b>
        {coverage.effortReview.adjustments.map((a,i)=><p key={i}><b>{a.refs} · {a.before} → {a.after} MD</b> {a.reason} {a.coveredBy&&"Included in "+a.coveredBy.join("; ")}</p>)}
        {coverage.effortReview.flags.length>0&&<details><summary>Review before confirming · {coverage.effortReview.flags.length} checks</summary>
          {coverage.effortReview.flags.map((flag,i)=><p key={i}>{flag}</p>)}
        </details>}
      </div>}
      {coverage.duration&&<p>Contract duration · {coverage.duration.text}</p>}
      <p>Standards mentioned · {coverage.standards.join(" · ")||"Check manually"}</p>
      <p>{coverage.matrix.length? (coverage.matrix.length-coverage.unassigned.length)+" / "+coverage.matrix.length+" clauses linked to tasks":"No numbered scope found"} · Verify wording and effort against the source.</p>
      {coverage.milestones.map((m,i)=><details key={i}><summary>Delivery {i+1} · {m.due} {m.page?"· p."+m.page:""}</summary>{m.unknownRefs?.length>0&&<p>Check OCR reference · {m.unknownRefs.join(", ")}</p>}<div>{m.items}</div></details>)}
      <details><summary>Time constraints and source clauses</summary>
        {coverage.standardsEvidence?.map(s=><p key={s.name}>{s.name} · {s.refs.join(", ")||"Review context"}</p>)}
        {coverage.constraints.map((c,i)=><p key={i}>{c.page?"p."+c.page:""} · {c.text}</p>)}
        {coverage.matrix.map(c=><p key={c.id}><b>{c.id} · {c.tasks.join(", ")} {c.page?"· p."+c.page:""}</b> {c.text}</p>)}
      </details>
    </div>;
}
