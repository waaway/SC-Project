import React, { useEffect, useState } from "react";

export default function ProjectDocumentsWorkspace({ mode, initialProjectId = "", onProjectChange }) {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(initialProjectId);
  const [documents, setDocuments] = useState([]);
  const [error, setError] = useState("");
  const query = "?category=" + encodeURIComponent(mode);

  useEffect(() => {
    let active = true;
    setError("");
    fetch("/api/project-documents/projects" + query).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load projects.");
      if (!active) return;
      setProjects(data.projects);
      setProjectId(id => data.projects.some(project => project.id === id) ? id : data.projects[0]?.id || "");
    }).catch(err => active && setError(err.message));
    return () => { active = false; };
  }, [query]);

  useEffect(() => {
    let active = true;
    setDocuments([]);
    if (!projectId) return;
    fetch("/api/project-documents/projects/" + encodeURIComponent(projectId) + query).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load documents.");
      if (active) setDocuments(data.documents);
    }).catch(err => active && setError(err.message));
    return () => { active = false; };
  }, [projectId, query]);

  return <section className="panel planning-panel">
    <div className="panel-heading"><h2>Project documents</h2></div>
    <div className="planning-form">
      <label className="planning-field">Project
        <select value={projectId} onChange={event => {
          setProjectId(event.target.value);
          setError("");
          onProjectChange?.(event.target.value);
        }}>
          <option value="">Choose a project</option>
          {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
      </label>
      {error && <p role="alert" className="auth-error">{error}</p>}
      {projectId && !documents.length && !error && <p>No documents to display.</p>}
      {documents.length > 0 && <ul>{documents.map(document => <li key={document.id}>
        <strong>{document.title}</strong> · {document.review_status}
        {document.source_filename && <> · <a href={"/api/project-documents/" + document.id + "/source"}>Download source</a></>}
      </li>)}</ul>}
    </div>
  </section>;
}
