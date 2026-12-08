import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle, Save } from "lucide-react";
import dossierFieldRegistry from "../shared/dossierFields.json";

const mappedFields = dossierFieldRegistry.fields;
const clientFields = mappedFields.filter(field => field.dossierPath.startsWith("client."));
const engagementFields = mappedFields.filter(field => field.dossierPath.startsWith("engagement."));
const allFields = [...clientFields,...engagementFields];

async function readJson(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Could not load the Project Dossier.");
  return data;
}
function flattenDossier(dossier) {
  const values = {};
  for (const field of clientFields) values[field.fieldId] = dossier.client?.[field.dossierPath.split(".")[1]] ?? "";
  for (const field of engagementFields) values[field.fieldId] = dossier.engagement?.[field.dossierPath.split(".")[1]] ?? "";
  return values;
}
function sameValue(left,right) {
  return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
}

export default function ProjectDossierWorkspace({ project }) {
  const [dossier,setDossier] = useState(null);
  const [values,setValues] = useState({});
  const [initial,setInitial] = useState({});
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  useEffect(() => {
    let alive = true;
    setLoading(true); setError(""); setNotice(""); setDossier(null);
    fetch(`/api/dossier/projects/${encodeURIComponent(project.id)}`)
      .then(readJson)
      .then(data => {
        if (!alive) return;
        const next = flattenDossier(data.dossier);
        setDossier(data.dossier); setValues(next); setInitial(next);
      })
      .catch(e => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  },[project.id]);
  const changed = useMemo(() => allFields.filter(field => !sameValue(values[field.fieldId],initial[field.fieldId])),[values,initial]);
  const setField = (fieldId,value) => { setValues(current => ({...current,[fieldId]:value})); setNotice(""); };
  const save = async () => {
    if (!changed.length || saving) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const fields = Object.fromEntries(changed.map(field=>[field.fieldId,values[field.fieldId]]));
      const data = await readJson(await fetch(`/api/dossier/projects/${encodeURIComponent(project.id)}`,{
        method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({fields})
      }));
      const next = flattenDossier(data.dossier);
      setDossier(data.dossier); setValues(next); setInitial(next);
      setNotice(`Saved ${changed.length} field${changed.length===1?"":"s"}. Values are recorded as Entered and still require review before issue.`);
    } catch(e) { setError(e.message); }
    finally { setSaving(false); }
  };
  const renderField = field => {
    const path = field.fieldId;
    const value = values[path];
    const provenance = dossier?.provenance?.[path];
    const status = provenance?.status || "empty";
    return <label className="dossier-field" key={path}>
      <span>{field.label}<small className={`dossier-field-status ${status}`}>{status}</small></span>
      {field.type === "string[]" ? <textarea rows={2} value={(value||[]).join("\n")} onChange={e=>setField(path,e.target.value.split("\n").map(item=>item.trim()).filter(Boolean))} placeholder="One item per line"/> :
       field.type === "enum" ? <select value={value||""} onChange={e=>setField(path,e.target.value||null)}><option value="">Not specified</option>{(field.options||[]).map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select> :
       <input type={field.type==="date"?"date":field.type==="integer"?"number":"text"} min={field.type==="integer"?"0":undefined} max={field.type==="integer"?"1000000":undefined} value={value ?? ""} onChange={e=>setField(path,field.type==="integer"?(e.target.value===""?null:Number(e.target.value)):(e.target.value||null))} placeholder={field.type==="integer"?"Enter a whole number":"Enter verified information"}/>}
      {provenance && <small className="dossier-provenance">Last updated {new Date(provenance.updatedAt).toLocaleString()} · {provenance.sourceType}</small>}
    </label>;
  };
  return <section className="project-dossier-workspace">
    <div className="project-dossier-heading"><div><h3>Project Dossier</h3><p>Shared project facts with field-level provenance</p></div><span>{dossier?.completeness ? `${dossier.completeness.client+dossier.completeness.engagement} / ${dossier.completeness.totalClientFields+dossier.completeness.totalEngagementFields} populated` : "Loading"}</span></div>
    {loading && <div className="dossier-loading"><LoaderCircle size={16}/> Loading dossier…</div>}
    {error && <div className="auth-error"><AlertCircle size={14}/>{error}</div>}
    {!loading && dossier && <>
      {dossier.project.legacyClientLabel && !values["client.legal_name"] && <div className="dossier-legacy-note"><AlertCircle size={14}/><span>Existing project client label: <b>{dossier.project.legacyClientLabel}</b>. It has not been copied into the registered legal entity because those meanings may differ. Confirm the correct legal entity before saving.</span></div>}
      <div className="dossier-group"><h4>Client identity</h4><div className="dossier-fields-grid">{clientFields.map(renderField)}</div></div>
      <div className="dossier-group"><h4>Engagement scope and delivery</h4><div className="dossier-fields-grid">{engagementFields.map(renderField)}</div></div>
      {notice && <div className="dossier-save-notice"><CheckCircle2 size={14}/>{notice}</div>}
      <div className="dossier-save-row"><small>Manual edits are recorded as Entered, not Confirmed. AI suggestions and final approval are separate states.</small><button className="primary-button" onClick={save} disabled={!changed.length||saving}><Save size={14}/>{saving?"Saving…":`Save ${changed.length||""} changes`}</button></div>
    </>}
  </section>;
}
