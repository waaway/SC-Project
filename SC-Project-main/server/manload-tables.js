const key = value => value.toUpperCase().replace(/[\s:_().-]+/g, "");
const fields = ["Customer Name","Project code","Date","Project Name","Service Name",
  "Scope of work","Security Consultant","Revision","Prepared by"].map(key);
const columns = ["CODE","DESCRIPTION","PAYMENTTERMS","DURATIONDAY","MANDAY"];

export function locateManloadTables(workbook, selection) {
  const tables = [];
  for (const sheet of workbook.worksheets) {
    const metadata = new Map();
    let quality;
    sheet.eachRow(row => row.eachCell((cell, col) => {
      if (cell.isMerged && cell.master !== cell) return;
      const label = key(cell.text);
      if (fields.includes(label)) metadata.set(label, cell);
      if (label === "QUALITYANDOTHERSTANDARDPLANNEDMD") quality = cell;
      if (label !== "CODE" || col + 4 > row.cellCount) return;
      if (!columns.every((name,i) => key(row.getCell(col+i).text) === name)) return;
      tables.push({sheet, row:row.number, col, metadata:new Map(metadata), quality});
    }));
  }
  if (!tables.length) throw Error("No Manload table found. Expected CODE, DESCRIPTION, PAYMENT TERMS, DURATION (DAY) and Manday on the same row.");
  const options = tables.map(({sheet,row,col}) => ({name:sheet.name,row,col}));
  if (selection !== undefined) {
    if (!Array.isArray(selection) || ![1,2].includes(selection.length) ||
        !selection.every(i => Number.isInteger(i) && tables[i]) ||
        new Set(selection.map(i => tables[i].sheet)).size !== selection.length)
      throw Error("Choose one table or two different worksheets for Onsite and Offsite.");
    return selection.map(i => tables[i]);
  }
  if (tables.length === 1) return tables;
  const matches = pattern => tables.filter(t => pattern.test(t.sheet.name));
  const on = matches(/on[\s_-]*site/i), off = matches(/off[\s_-]*site/i);
  if (tables.length === 2 && on.length === 1 && off.length === 1 && on[0].sheet !== off[0].sheet)
    return [on[0],off[0]];
  throw Object.assign(Error("Choose the Manload worksheets to preview."), {sheetOptions:options});
}

export function manloadMetadata({sheet,metadata,quality,row}) {
  if (!quality || quality.row < 2 || quality.row+1 >= row)
    throw Error(sheet.name + ": missing team block above the task table (Quality and Other Standard Planned MD).");
  return fields.map(label => {
    const cell = metadata.get(label);
    if (!cell) throw Error(sheet.name + ": missing project field " + label + " above row " + row + ".");
    return sheet.getCell(cell.row, cell.col+1);
  });
}
