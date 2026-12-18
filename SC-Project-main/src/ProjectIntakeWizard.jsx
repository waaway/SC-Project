import ManloadEstimate from "./ManloadEstimate.jsx";
import { ModalFrame } from "./AppDialog.jsx";
import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, CheckCircle2, Clock, FileText, LoaderCircle, Plus, Sparkles, X } from "lucide-react";

import { manloadProgressStages, readManloadProgress } from "../shared/manload-progress.js";

async function fileToBase64(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  return btoa(binary);
}

async function readResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (HTTP ${response.status}).`);
    error.aiUsage = data.aiUsage;
    throw error;
  }
  return data;
}

function durationLabel(ms) {
  const seconds = Math.floor(ms / 1000);
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

const tokenNumber = new Intl.NumberFormat("en");

export default function ProjectIntakeWizard({ onClose, onSave, onComplete, allowedPages = [] }) {
  const [customerName, setCustomerName] = useState("");
  const [projectCode, setProjectCode] = useState("");
  const [serviceName, setServiceName] = useState("ISO/IEC 27001:2022 Implement and Certification");
  const [organizationType, setOrganizationType] = useState("private");
  const [projectSize, setProjectSize] = useState("M");
  const [scopeOfWork, setScopeOfWork] = useState("");
  const [torFile, setTorFile] = useState(null);
  const torInputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [project, setProject] = useState(null);
  const [manloadResult, setManloadResult] = useState(null);
  const [generationStarted, setGenerationStarted] = useState(null);
  const [generationElapsed, setGenerationElapsed] = useState(0);
  const [generationStage, setGenerationStage] = useState("prepare");
  const [stageDetail,setStageDetail]=useState("");
  const activeStageIndex = manloadProgressStages.findIndex(([id])=>id===generationStage);
  const [generationMetrics, setGenerationMetrics] = useState(null);
  useEffect(() => {
    if (generationStarted === null) return;
    const timer = window.setInterval(() => setGenerationElapsed(performance.now() - generationStarted), 250);
    return () => window.clearInterval(timer);
  }, [generationStarted]);
  const canImportManload = allowedPages.includes("Manload");
  const generateManload = async created => {
    const torContext = String(created.torExtractedText || "").trim();
    const scopeContext = scopeOfWork.trim();
    if (!scopeContext && !torContext) throw new Error("The TOR was saved, but no readable text was extracted. Add a manual Scope of Work summary below, then retry Manload generation.");
    const response = await fetch(`/api/planning/projects/${encodeURIComponent(created.id)}/manload/generate`, {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
      body: JSON.stringify({ scopeOfWork: scopeContext, confirmLocalAIProcessing: true })
    });
    const result = response.ok && response.headers.get("Content-Type")?.includes("application/x-ndjson")
      ? await readManloadProgress(response,(stage,detail)=>{setGenerationStage(stage);setStageDetail(detail);})
      : await readResponse(response);
    if (!result.previewToken || !result.phaseCount || !result.sectionCount || !result.totalDurationDays || !result.totalManDays) {
      throw new Error("Manload generation returned incomplete worksheet data. Review the Scope of Work and retry generation before opening the project.");
    }
    setManloadResult(result);
    setNotice("");
    setError("");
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
      setNotice("");
    } catch (err) {
      setError(err.message || "Could not complete project intake.");
    } finally { setBusy(false); }
  };

  const retryGeneration = async () => {
    if (!project || busy) return;
    const started = performance.now();
    let aiUsage;
    setBusy(true); setError(""); setNotice("");
    setGenerationMetrics(null); setGenerationElapsed(0); setGenerationStage("prepare"); setGenerationStarted(started);
    try { aiUsage = (await generateManload(project)).aiUsage; }
    catch (err) {
      aiUsage = err.aiUsage;
      setError(err.message || "Manload generation failed. Please retry.");
    } finally {
      setGenerationMetrics({ elapsedMs: performance.now() - started, aiUsage });
      setGenerationStarted(null); setBusy(false);
    }
  };

  const confirmEstimate=async()=>{
    if(!manloadResult?.previewToken||busy)return;
    setBusy(true);setError("");
    try{
      const result=await readResponse(await fetch(`/api/planning/projects/${encodeURIComponent(project.id)}/manload/confirm`,{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({previewToken:manloadResult.previewToken})
      }));
      if(!result.saved)throw Error("Confirmation was not received.");
      onComplete?.(project);
    }catch(e){setError(e.message);}
    finally{setBusy(false);}
  };
  const finish = () => { if (project) onComplete?.(project); };
  const hasResult = Boolean(project);
  return <ModalFrame className="project-intake-modal" labelledBy="project-intake-title" onClose={onClose} busy={busy}>
      <div className="modal-heading"><div><small>SC WORKSPACE · PROJECT INTAKE</small><h2 id="project-intake-title">{hasResult ? manloadResult ? "Review Manload estimate" : "Review project & generate Manload" : "Create new project"}</h2><p>{hasResult ? `${project.name} · ${project.project_code || project.id}` : "Enter the engagement details and Scope of Work. Generate the Manload after creating the project."}</p></div><button className="icon-button" type="button" onClick={onClose} disabled={busy}><X size={17}/></button></div>
      {error && <div className="auth-error project-intake-alert"><AlertCircle size={15}/><span>{error}</span></div>}
      {notice && <div className="project-intake-success"><CheckCircle2 size={15}/><span>{notice}</span></div>}
      {!hasResult ? <form onSubmit={submit}>
        <div className="project-intake-grid">
          <label className="field">Customer Name<input required autoFocus maxLength={160} value={customerName} onChange={event => setCustomerName(event.target.value)} placeholder="Enter customer / organization name"/></label>
          <label className="field">Project Code<input required maxLength={80} value={projectCode} onChange={event => setProjectCode(event.target.value)} placeholder="e.g. SC2026-001"/></label>
          <label className="field">Service Name<select required value={serviceName} onChange={event => setServiceName(event.target.value)}><option value="ISO/IEC 27001:2022 Implement and Certification">ISO/IEC 27001:2022 Implement and Certification</option><option>ISO/IEC 27001:2022 Surveillance</option><option>ISO/IEC 27001:2022 Recertification</option></select></label>
          <label className="field">Project Size<select value={projectSize} onChange={event => setProjectSize(event.target.value)}><option value="S">S · Small</option><option value="M">M · Medium</option><option value="L">L · Large</option></select></label>
          <label className="field">Organization Type<select required value={organizationType} onChange={event => { setOrganizationType(event.target.value); if (event.target.value !== "government") setTorFile(null); }}><option value="private">Private Sector</option><option value="government">Government</option></select></label>
        </div>
        <div className="project-intake-source">
          <div className="project-intake-source-heading"><FileText size={17}/><div><b>Scope of Work</b><small>Enter the agreed project scope. You will review it before generating the Manload.</small></div></div>
          <label className="field">Scope of Work<textarea required={!torFile} rows={6} maxLength={20000} value={scopeOfWork} onChange={event => setScopeOfWork(event.target.value)} placeholder="Describe the project scope, number of departments and users, locations, systems, deliverables, exclusions, and any known constraints..."/></label>
        </div>
        {organizationType === "government" && <div className="project-intake-source project-intake-tor">
          <div className="project-intake-source-heading"><FileText size={17}/><div><b>Terms of Reference (TOR)</b><small>Attach the government TOR document. PDF or DOCX, maximum 12 MB.</small></div></div>
          <label className="field">TOR File<input ref={torInputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={event => setTorFile(event.target.files?.[0] || null)}/></label>
          {torFile && <div className="project-intake-file"><FileText size={14}/><span>{torFile.name}</span><button type="button" onClick={() => { setTorFile(null); if (torInputRef.current) torInputRef.current.value = ""; }} aria-label="Remove TOR"><X size={13}/></button></div>}
        </div>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose} disabled={busy}>Cancel</button><button type="submit" className="primary-button action-positive" disabled={busy || !customerName.trim() || !projectCode.trim() || (!scopeOfWork.trim() && !torFile)}>{busy ? <><LoaderCircle size={15} className="project-intake-spin"/> Creating project...</> : <><Plus size={15}/> Create project</>}</button></div>
      </form> : <div className="project-intake-review">
        {!manloadResult && generationStarted === null && <div className="project-intake-source project-intake-project-review"><div className="project-intake-source-heading"><CheckCircle2 size={17}/><div><b>Project created · review before Manload</b><small>Local Qwen3.5-9B will review the scope and TOR. No worksheet is saved until you confirm the preview.</small></div></div><div className="project-intake-review-facts"><span><small>Customer</small><b>{project.client || customerName}</b></span><span><small>Project Code</small><b>{project.project_code || projectCode}</b></span><span><small>Service</small><b>{project.service_name || serviceName}</b></span><span><small>Project Size</small><b>{project.project_size || projectSize}</b></span></div><label className="field project-intake-review-scope">Scope of Work<textarea rows={4} maxLength={20000} value={scopeOfWork} onChange={event => setScopeOfWork(event.target.value)} placeholder={project.torExtractedText?.trim() ? "Optional manual scope notes to combine with the extracted TOR..." : "No readable text was extracted from the TOR. Enter a manual Scope of Work summary here, then click Generate Manload..."} /></label></div>}
        {project.tor_source_filename && <div className="project-intake-source project-intake-tor-review"><div className="project-intake-source-heading"><FileText size={17}/><div><b>TOR extraction status</b><small>{project.tor_source_filename} · {project.torExtraction?.method || "document-text"}</small></div></div><div className="project-intake-tor-meta"><span>{project.torExtraction?.status === "ocr_review_required" ? "OCR completed · review required" : project.torExtraction?.status === "text_extracted" ? "Text extracted" : "Manual review required"}</span><span>{project.torExtraction?.pageCount || "?"} pages</span><span>{project.torExtraction?.characterCount || 0} extracted characters</span>{project.torExtraction?.includedPages?.length > 0 && <span>Pages read: {project.torExtraction.includedPages.join(", ")}</span>}</div>{project.torExtraction?.warning && <small className="project-intake-tor-warning">{project.torExtraction.warning}</small>}{project.torExtractedText && <details className="project-intake-tor-text"><summary>Review extracted TOR text</summary><pre>{project.torExtractedText}</pre></details>}</div>}
        {generationStarted !== null && <section className="manload-live-progress" aria-label="Manload progress">
          <header>
            <strong role="status">{manloadProgressStages[activeStageIndex]?.[1] || "Generating Manload"}{stageDetail?" · "+stageDetail:""}</strong>
            <span><Clock size={14}/> {durationLabel(generationElapsed)}</span>
          </header>
          <ol>{manloadProgressStages.map(([id,label],index)=><li key={id} aria-current={index===activeStageIndex?"step":undefined}>
            {index<activeStageIndex ? <CheckCircle2 size={15} aria-label="Done"/> : index===activeStageIndex
              ? <LoaderCircle size={15} className="project-intake-spin" aria-hidden="true"/> : <span className="manload-progress-dot" aria-label="Pending"/>}
            <span>{label}</span>
          </li>)}</ol>
          <small>Token totals appear when the model calls finish.</small>
        </section>}
        {generationMetrics && <div className="project-intake-ai-metrics">
          <span><Clock size={14}/> Total time <strong>{durationLabel(generationMetrics.elapsedMs)}</strong></span>
          {generationMetrics.aiUsage?.calls > 0 && <span>Time waiting for AI <strong>{durationLabel(generationMetrics.aiUsage.durationMs)}</strong></span>}
          {generationMetrics.aiUsage?.totalTokens != null ? <>
            <span>Tokens reported <strong>{tokenNumber.format(generationMetrics.aiUsage.totalTokens)}</strong></span>
            <small>{tokenNumber.format(generationMetrics.aiUsage.inputTokens)} input · {tokenNumber.format(generationMetrics.aiUsage.outputTokens)} output{generationMetrics.aiUsage.reportedCalls < generationMetrics.aiUsage.calls && ` · Partial count (${generationMetrics.aiUsage.reportedCalls}/${generationMetrics.aiUsage.calls} AI calls)`}</small>
          </> : <small>Token usage unavailable.</small>}
        </div>}
        {manloadResult && <ManloadEstimate plan={manloadResult}/>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose} disabled={busy}>Close</button>{error&&!manloadResult&&<button type="button" className="secondary-button" onClick={finish}>Open Manload to import</button>}{manloadResult ? <>
          <button type="button" className="secondary-button" disabled={busy} onClick={()=>{setManloadResult(null);setGenerationMetrics(null);setError("");}}>Edit scope</button>
          <button type="button" className="primary-button action-positive" disabled={busy} onClick={confirmEstimate}><ArrowRight size={15}/>{busy?"Saving…":"Confirm & save Manload"}</button></> : <button type="button" className="primary-button action-positive" onClick={retryGeneration} disabled={busy}>{busy ? <><LoaderCircle size={15} className="project-intake-spin"/> Generating Manload...</> : <><Sparkles size={15}/> Generate Manload</>}</button>}</div>
      </div>}
  </ModalFrame>;
}
