import React, { useMemo, useState } from "react";
import { AlertCircle, ArrowRight, CheckCircle2, FileSpreadsheet, FileText, LoaderCircle, Plus, RefreshCw, Sparkles, Upload, X } from "lucide-react";

async function fileToBase64(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  return btoa(binary);
}

async function readResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (HTTP ${response.status}).`);
  return data;
}

function buildWorkbookSource(parsed) {
  const onsite = parsed.sheets?.onsite || {};
  const offsite = parsed.sheets?.offsite || {};
  const phases = (onsite.sections || []).map(section => `${section.name.trim()} (${section.durationDays} days)\n${(section.tasks || []).map(task => `${task.code}: ${task.description}`).join("\n")}`).join("\n\n");
  const scopes = [onsite.scope, offsite.scope].filter(Boolean).join("\n");
  const normalizedScope = scopes
    .replace(/\b(\d+)\s*ppl\b/gi, "$1 people")
    .replace(/^\s*-\s*COMMS:\s*EN\s*$/gim, "Communications are in English")
    .replace(/^\s*-\s*DOC:\s*EN\s*$/gim, "Documents are in English");
  const duration = (onsite.sections || []).reduce((sum, section) => sum + Number(section.durationDays || 0), 0);
  const tasks = (onsite.sections || []).flatMap(section => section.tasks || []);
  const mandays = tasks.reduce((sum, task) => sum + Object.values(task.allocations || {}).reduce((n, allocation) => n + Number(allocation.offsiteDays || 0) + Number(allocation.onsiteDays || 0), 0), 0);
  return [
    `Customer name: ${parsed.projectIdentity?.customer || ""}`,
    `Project code: ${parsed.projectIdentity?.projectCode || ""}`,
    `Project name: ${parsed.projectIdentity?.projectName || ""}`,
    `Service name: ${parsed.header?.serviceName || ""}`,
    "Certification type: First certification",
    `Scope of work:\n${normalizedScope}`,
    `Project phases and activities:\n${phases}`,
    `Reference Manload: ${duration} planned phase days and ${mandays} allocated Man-days. These are imported source-plan values, not AI estimates.`,
  ].filter(Boolean).join("\n\n").slice(0, 20_000);
}

function displayFacts(facts) {
  const rows = [];
  for (const [section, fields] of Object.entries(facts || {})) {
    if (["evidence", "missing"].includes(section) || !fields || typeof fields !== "object") continue;
    for (const [key, value] of Object.entries(fields)) {
      if (value === null || value === "" || (Array.isArray(value) && !value.length)) continue;
      rows.push({ key: `${section}.${key}`, value: Array.isArray(value) ? value.join(", ") : String(value) });
    }
  }
  return rows;
}

export default function ProjectIntakeWizard({ onClose, onSave, onComplete, allowedPages = [] }) {
  const [customerName, setCustomerName] = useState("");
  const [projectCode, setProjectCode] = useState("");
  const [serviceName, setServiceName] = useState("ISO/IEC 27001:2022 Implement and Certification");
  const [organizationType, setOrganizationType] = useState("private");
  const [projectSize, setProjectSize] = useState("M");
  const [scopeOfWork, setScopeOfWork] = useState("");
  const [torFile, setTorFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [project, setProject] = useState(null);
  const [preview, setPreview] = useState(null);
  const [extraction, setExtraction] = useState(null);
  const [manloadResult, setManloadResult] = useState(null);
  const canImportManload = allowedPages.includes("Manload");
  const facts = useMemo(() => displayFacts(extraction?.facts), [extraction]);

  const generateManload = async created => {
    const torContext = String(created.torExtractedText || "").trim();
    const scopeContext = scopeOfWork.trim();
    const source = torContext
      ? `${scopeContext.slice(0, Math.min(scopeContext.length, 12000))}\n\nExtracted TOR content:\n${torContext.slice(0, Math.max(0, 19980 - Math.min(scopeContext.length, 12000)))}`.slice(0, 20000)
      : scopeContext.slice(0, 20000);
    if (!source.trim()) throw new Error("The TOR was saved, but no readable text was extracted. Add a manual Scope of Work summary below, then retry Manload generation.");
    const result = await readResponse(await fetch(`/api/planning/projects/${encodeURIComponent(created.id)}/manload/generate`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sowText: source, customerName: customerName.trim(), projectCode: projectCode.trim(), serviceName, scopeOfWork: scopeContext, confirmLocalAIProcessing: true })
    }));
    if (!result.phaseCount || !result.sectionCount || !result.totalDurationDays || !result.totalManDays) {
      throw new Error("Manload generation returned incomplete worksheet data. Review the Scope of Work and retry generation before opening the project.");
    }
    setManloadResult(result);
    setNotice("Project created and complete Manload generated. Opening the project worksheet...");
    setError("");
    onComplete?.(created);
    return result;
  };

  const submit = async event => {
    event.preventDefault();
    if (busy || !customerName.trim() || !projectCode.trim() || (!scopeOfWork.trim() && !torFile)) return;
    if (!canImportManload) { setError("Your account does not have Manload access, so it cannot generate the project Manload."); return; }
    if (torFile && torFile.size > 12 * 1024 * 1024) { setError("The TOR file must be 12 MB or smaller."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const payload = { customerName: customerName.trim(), projectCode: projectCode.trim(), serviceName, organizationType, projectSize, scopeOfWork: scopeOfWork.trim(), stage: "Manload" };
      if (torFile) { payload.torFilename = torFile.name; payload.torFileBase64 = await fileToBase64(torFile); }
      const created = await onSave(payload);
      setProject(created);
      await generateManload(created);
    } catch (err) {
      setError(err.message || "Could not complete project intake.");
    } finally { setBusy(false); }
  };

  const retryGeneration = async () => {
    if (!project || busy) return;
    setBusy(true); setError(""); setNotice("");
    try { await generateManload(project); }
    catch (err) { setError(err.message || "Manload generation failed. Please retry."); }
    finally { setBusy(false); }
  };

  const finish = () => { if (project && manloadResult) onComplete?.(project); };
  const hasResult = Boolean(project);
  return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && !busy && onClose()}>
    <section className="modal project-intake-modal" role="dialog" aria-modal="true" aria-labelledby="project-intake-title">
      <div className="modal-heading"><div><small>SC WORKSPACE · PROJECT INTAKE</small><h2 id="project-intake-title">{hasResult ? "SOW analysis review" : "Create new project"}</h2><p>{hasResult ? `${project.name} · ${project.project_code || project.id}` : "Enter the engagement details and source scope. SC AI will analyse them locally."}</p></div><button className="icon-button" type="button" onClick={onClose} disabled={busy}><X size={17}/></button></div>
      {error && <div className="auth-error project-intake-alert"><AlertCircle size={15}/><span>{error}</span></div>}
      {notice && <div className="project-intake-success"><CheckCircle2 size={15}/><span>{notice}</span></div>}
      {!hasResult ? <form onSubmit={submit}>
        <div className="project-intake-grid">
          <label className="field">Customer Name<input required autoFocus maxLength={160} value={customerName} onChange={event => setCustomerName(event.target.value)} placeholder="Enter customer / organization name"/></label>
          <label className="field">Project Code<input required maxLength={80} value={projectCode} onChange={event => setProjectCode(event.target.value)} placeholder="e.g. SC2026-001"/></label>
          <label className="field">Service Name<select required value={serviceName} onChange={event => setServiceName(event.target.value)}><option value="ISO/IEC 27001:2022 Implement and Certification">ISO/IEC 27001:2022 Implement and Certification</option></select></label>
          <label className="field">Project Size<select value={projectSize} onChange={event => setProjectSize(event.target.value)}><option value="S">S · Small</option><option value="M">M · Medium</option><option value="L">L · Large</option></select></label>
          <label className="field">Organization Type<select required value={organizationType} onChange={event => { setOrganizationType(event.target.value); if (event.target.value !== "government") setTorFile(null); }}><option value="private">Private Sector</option><option value="government">Government</option></select></label>
        </div>
        <div className="project-intake-source">
          <div className="project-intake-source-heading"><FileText size={17}/><div><b>Scope of Work</b><small>Paste the agreed project scope or key requirements. This is used to estimate the Manload.</small></div></div>
          <label className="field">Scope of Work<textarea required={!torFile} rows={6} maxLength={20000} value={scopeOfWork} onChange={event => setScopeOfWork(event.target.value)} placeholder="Describe the project scope, number of departments and users, locations, systems, deliverables, exclusions, and any known constraints..."/></label>
        </div>
        {organizationType === "government" && <div className="project-intake-source project-intake-tor">
          <div className="project-intake-source-heading"><FileText size={17}/><div><b>Terms of Reference (TOR)</b><small>Attach the government TOR document. PDF or DOCX, maximum 12 MB.</small></div></div>
          <label className="field">TOR File<input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={event => setTorFile(event.target.files?.[0] || null)}/></label>
          {torFile && <div className="project-intake-file"><FileText size={14}/><span>{torFile.name}</span><button type="button" onClick={() => setTorFile(null)} aria-label="Remove TOR"><X size={13}/></button></div>}
        </div>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose} disabled={busy}>Cancel</button><button type="submit" className="primary-button action-positive" disabled={busy || !customerName.trim() || !projectCode.trim() || (!scopeOfWork.trim() && !torFile)}>{busy ? <><LoaderCircle size={15} className="project-intake-spin"/> Creating and generating Manload...</> : <><Plus size={15}/> Create Project & Generate Manload</>}</button></div>
      </form> : <div className="project-intake-review">
        {project.tor_source_filename && <div className="project-intake-source project-intake-tor-review"><div className="project-intake-source-heading"><FileText size={17}/><div><b>TOR extraction status</b><small>{project.tor_source_filename} · {project.torExtraction?.method || "document-text"}</small></div></div><div className="project-intake-tor-meta"><span>{project.torExtraction?.status === "ocr_review_required" ? "OCR completed · review required" : project.torExtraction?.status === "text_extracted" ? "Text extracted" : "Manual review required"}</span><span>{project.torExtraction?.pageCount || "?"} pages</span><span>{project.torExtraction?.characterCount || 0} extracted characters</span>{project.torExtraction?.includedPages?.length > 0 && <span>Selected pages: {project.torExtraction.includedPages.join(", ")}</span>}</div>{project.torExtraction?.warning && <small className="project-intake-tor-warning">{project.torExtraction.warning}</small>}{project.torExtractedText && <details className="project-intake-tor-text"><summary>Review extracted TOR text</summary><pre>{project.torExtractedText}</pre></details>}</div>}
        {!manloadResult && <div className="project-intake-source"><div className="project-intake-source-heading"><FileText size={17}/><div><b>Scope summary and corrections</b><small>Add missing scope details or correct OCR text before retrying the estimate. Leave blank when the extracted TOR is sufficient.</small></div></div><label className="field">Additional Scope of Work<textarea rows={4} maxLength={20000} value={scopeOfWork} onChange={event => setScopeOfWork(event.target.value)} placeholder="Add departments, number of users, systems, locations, standards, deliverables or any TOR details that need clarification..."/></label></div>}
        {manloadResult && <div className="project-intake-import-summary">
          <b><CheckCircle2 size={14}/> Complete Manload generated and saved</b>
          <div>
            <span>{manloadResult.sectionCount} phase groups</span>
            <span>{manloadResult.phaseCount} activities</span>
            <span>{manloadResult.totalDurationDays} phase-duration days</span>
            <span>{manloadResult.onsiteWorksheetManDays} onsite Man-days</span>
            <span>{manloadResult.offsiteWorksheetManDays} offsite Man-days</span>
          </div>
          <small>{manloadResult.customer} · {manloadResult.projectCode} · {manloadResult.serviceName}</small>
          <small>AI team recommendation: {manloadResult.recommendedTeamSize} members · {manloadResult.actualTeamSlots} team slots created or retained. Existing members were preserved; new slots are ready for assignment.</small>
          <small>{manloadResult.aiRationale}</small>
          {manloadResult.scopeWarnings?.length > 0 && <div className="project-intake-scope-warnings"><b>Additional TOR scope requires review</b>{manloadResult.scopeWarnings.map((warning,index)=><small key={index}>{warning}</small>)}</div>}
        </div>}
        {preview && <div className="project-intake-import-summary"><b><CheckCircle2 size={14}/> Manload workbook imported</b><div><span>{preview.sheets?.onsite?.sections?.length || 0} phases</span><span>{(preview.sheets?.onsite?.sections || []).reduce((sum, section) => sum + (section.tasks || []).length, 0)} activities</span><span>{preview.team?.filter(member => member.name).length || 0} named team members</span></div><small>{preview.projectIdentity?.projectCode || "Project code not supplied"} · {preview.header?.serviceName || "Service name not supplied"}</small></div>}
        {extraction && <>
          <div className="project-intake-section-title"><Sparkles size={16}/> Extracted facts <span>{extraction.model || "Local model"}</span></div>
          {extraction.warning && <div className="project-intake-alert"><AlertCircle size={15}/><span>{extraction.warning}</span></div>}
          <div className="project-intake-facts">{facts.map(item => <div key={item.key}><small>{item.key.replaceAll("_", " ")}</small><b>{item.value}</b></div>)}{facts.length === 0 && <div className="project-intake-empty">No facts were extracted. Check the source text and try again.</div>}</div>
          <div className="project-intake-section-title">Evidence quotes <span>{Object.keys(extraction.facts?.evidence || {}).length} grounded fields</span></div>
          <div className="project-intake-evidence">{Object.entries(extraction.facts?.evidence || {}).map(([key, item]) => <div key={key}><b>{key}</b><q>{item.quote}</q></div>)}</div>
          <div className="project-intake-section-title">Missing information <span>{extraction.facts?.missing?.length || 0} questions</span></div>
          <div className="project-intake-missing">{(extraction.facts?.missing || []).map((item, index) => <div key={`${item.field}-${index}`}><b>{item.field}</b><span>{item.question}</span></div>)}</div>
          <p className="project-intake-footnote">These are AI suggestions, not approved project facts. Review and confirm them before using them in client-facing documents. Existing Manload values remain the source of truth.</p>
        </>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose} disabled={busy}>Close</button>{manloadResult ? <button type="button" className="primary-button action-positive" onClick={finish}><ArrowRight size={15}/> Open Manload workspace</button> : <button type="button" className="primary-button action-positive" onClick={retryGeneration} disabled={busy}>{busy ? <><LoaderCircle size={15} className="project-intake-spin"/> Generating Manload...</> : <><RefreshCw size={15}/> Retry Manload generation</>}</button>}</div>
      </div>}
    </section>
  </div>;
}
