import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import AuthGate from "./AuthGate.jsx";
import PlanningWorkspace from "./PlanningWorkspace.jsx";
import ProjectDocumentsWorkspace from "./ProjectDocumentsWorkspace.jsx";
import "./styles.css";

const planning = { Manload: "setup", Proposal: "proposal", "Kick-off": "kickoff" };
const documents = { "Audit Checklist": "audit", "Audit Report": "report", "Close Meeting": "close", Policy: "policy" };
const pageNames = ["Projects", ...Object.keys(planning), ...Object.keys(documents)];

function Projects({ canCreate, onOpen, canPlan }) {
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    fetch("/api/projects").then(async response => {
      if (!response.ok) throw new Error("Could not load projects.");
      setProjects((await response.json()).projects);
    }).catch(err => setError(err.message));
  }, []);
  async function create(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/projects", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create the project.");
      setProjects(current => [data.project, ...current]);
      form.reset();
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  return <section className="panel">
    <h2>Projects</h2>
    {error && <p role="alert">{error}</p>}
    {canCreate && <form className="project-form" onSubmit={create}>
      <label>Project name<input name="name" required maxLength={160}/></label>
      <label>Client name<input name="client" required maxLength={160}/></label>
      <button className="primary-button" disabled={saving}>{saving ? "Creating…" : "Create project"}</button>
    </form>}
    {projects.length ? <ul className="projects">{projects.map(project => <li key={project.id}>
      <div><strong>{project.name}</strong><small>{project.client} · {project.stage}</small></div>
      {canPlan && <button type="button" onClick={() => onOpen(project.id)}>Open plan</button>}
    </li>)}</ul> : <p>No projects to display.</p>}
  </section>;
}

function Workspace({ session }) {
  const pages = pageNames.filter(name => session.access?.pages?.includes(name));
  const [page, setPage] = useState(pages[0]);
  const [projectId, setProjectId] = useState("");
  const [error, setError] = useState("");
  async function signOut() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Could not sign out.");
      window.location.reload();
    } catch (err) { setError(err.message); }
  }
  return <div className="workspace">
    <header><h1>SC Project</h1><button onClick={signOut}>Sign out</button></header>
    <nav aria-label="Workspace">{pages.map(name => <button key={name} type="button" aria-current={name === page ? "page" : undefined} onClick={() => setPage(name)}>{name}</button>)}</nav>
    <main>
      {error && <p role="alert">{error}</p>}
      {!page && <p>Your account has no project pages assigned.</p>}
      {page === "Projects" && <Projects canCreate={session.access?.canCreateProjects} canPlan={pages.includes("Manload")} onOpen={id => {setProjectId(id);setPage("Manload");}}/>}
      {planning[page] && <PlanningWorkspace key={page} mode={planning[page]} initialProjectId={projectId} onProjectChange={setProjectId}/>}
      {documents[page] && <ProjectDocumentsWorkspace key={page} mode={documents[page]} initialProjectId={projectId} onProjectChange={setProjectId}/>}
    </main>
  </div>;
}

function App() {
  const [session, setSession] = useState(null);
  return <AuthGate onAuthenticated={setSession}>{session && <Workspace session={session}/>}</AuthGate>;
}

createRoot(document.getElementById("root")).render(<App/>);
