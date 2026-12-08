import React, { useEffect, useState } from "react";

const pages = {
  setup: { heading: "Work plan", label: "Download spreadsheet", format: "manload" },
  proposal: { heading: "Proposal", label: "Download proposal", format: "proposal" },
  kickoff: { heading: "Kick-off", label: "Download slides", format: "kickoff" }
};

async function jsonRequest(url, options) {
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The request failed.");
  return result;
}

export default function PlanningWorkspace({ mode, initialProjectId = "", onProjectChange }) {
  const page = pages[mode];
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(initialProjectId);
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const url = "/api/planning/projects/" + encodeURIComponent(projectId);

  useEffect(() => {
    jsonRequest("/api/planning/projects").then(({ projects: list }) => {
      setProjects(list);
      setProjectId(current => list.some(project => project.id === current) ? current : list[0]?.id || "");
    }).catch(err => setError(err.message));
  }, []);

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    setPlan(null);
    setError("");
    jsonRequest(url).then(data => active && setPlan(data)).catch(err => active && setError(err.message));
    return () => { active = false; };
  }, [projectId, url]);

  async function download() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url + "/template-export/" + page.format);
      if (!response.ok) throw new Error((await response.json()).error || "Could not export this project.");
      const fileUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = fileUrl;
      link.download = page.format + "." + { manload: "xlsx", proposal: "docx", kickoff: "pptx" }[page.format];
      link.click();
      setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <section className="panel planning-panel">
    <div className="panel-heading"><h2>{page.heading}</h2></div>
    <div className="planning-form">
      <label className="planning-field">Project
        <select value={projectId} onChange={event => {
          setProjectId(event.target.value);
          onProjectChange?.(event.target.value);
        }}>
          <option value="">Choose a project</option>
          {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
      </label>
      {error && <p role="alert" className="auth-error">{error}</p>}
      {plan && <>
        {plan.phases?.length ? <div className="planning-table-wrap">
          <table className="planning-table">
            <thead><tr><th>Activity</th><th>Start</th><th>End</th><th>Person-days</th></tr></thead>
            <tbody>{plan.phases.map(phase => <tr key={phase.id}>
              <td>{phase.phase_name}</td><td>{phase.start_date || "—"}</td>
              <td>{phase.end_date || "—"}</td><td>{phase.mandays}</td>
            </tr>)}</tbody>
          </table>
        </div> : <p>No activities have been saved for this project.</p>}
        <div className="planning-actions">
          <button type="button" className="primary-button" disabled={busy || !plan.phases?.length} onClick={download}>{busy ? "Preparing file…" : page.label}</button>
        </div>
      </>}
    </div>
  </section>;
}
