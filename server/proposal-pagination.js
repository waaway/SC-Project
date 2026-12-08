import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run=promisify(execFile);
async function executable(candidates) {
  for(const file of candidates) {
    try { await fs.access(file,fs.constants.X_OK); return file; } catch {}
  }
}
export async function proposalPages(bytes, headings) {
  const office=await executable([process.env.SC_SOFFICE,"/Applications/LibreOffice.app/Contents/MacOS/soffice",path.join(os.homedir(),"Library/Caches/SC-Control-Center/LibreOffice.app/Contents/MacOS/soffice"),"/usr/bin/soffice"].filter(Boolean));
  const pdfText=await executable(["/opt/homebrew/bin/pdftotext","/usr/local/bin/pdftotext","/usr/bin/pdftotext"]);
  if(!office || !pdfText)return [];
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),"sc-pagination-"));
  try {
    const source=path.join(dir,"Proposal.docx");
    await fs.writeFile(source,bytes,{mode:0o600});
    await run(office,["-env:UserInstallation="+pathToFileURL(path.join(dir,"profile")).href,"--headless","--convert-to","pdf","--outdir",dir,source],{timeout:45000});
    const {stdout}=await run(pdfText,["-layout",path.join(dir,"Proposal.pdf"),"-"],{timeout:8000,maxBuffer:4000000});
    const norm=s=>s.replace(/[^a-z0-9]/gi,"").toUpperCase();
    const pages=stdout.split("\f").map(p=>p.split("\n").map(norm));
    let page=pages.findIndex(lines=>lines.includes("TABLEOFCONTENTS"))+1;
    if(!page)return [];
    return headings.map(heading=>{
      const index=pages.findIndex((lines,i)=>i>=page&&lines.includes(norm(heading)));
      if(index<0)return null;
      page=index;return index+1;
    });
  } catch {return [];} finally {await fs.rm(dir,{recursive:true,force:true});}
}
