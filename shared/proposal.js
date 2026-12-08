// Source fields are intentionally immutable in snapshot-based proposal drafts.
// Correct the Manload and regenerate to update team, dates, tasks or effort.
const editable = new Set(["revision","date","author","reviewer","approver","contact-name","contact-role","contact-phone","contact-email","outputs","terms"]);
export function isProposalFieldEditable(draft,field){
  return draft?.snapshotVersion!==1 || editable.has(field.id);
}
