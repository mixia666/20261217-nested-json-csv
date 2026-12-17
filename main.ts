const { readFileSync, readdirSync, writeFileSync } = require('node:fs');

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const rows = JSON.parse(readFileSync(inDir + '/' + name, 'utf8'));

const colIndex = new Map();
const colNames = [];
const outRows = new Array(rows.length);

const NEEDS_QUOTE = /[",\n\r]/;
function escapeCell(s) {
  if (NEEDS_QUOTE.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function walk(obj, prefix, cells) {
  for (const key in obj) {
    const v = obj[key];
    const col = prefix === '' ? key : prefix + '.' + key;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      walk(v, col, cells);
    } else {
      let idx = colIndex.get(col);
      if (idx === undefined) {
        idx = colNames.length;
        colIndex.set(col, idx);
        colNames.push(col);
      }
      let s;
      if (v === null) s = '';
      else if (typeof v === 'string') s = v;
      else if (Array.isArray(v)) s = JSON.stringify(v);
      else s = String(v);
      cells.push(idx, escapeCell(s));
    }
  }
}

for (let r = 0; r < rows.length; r++) {
  const cells = [];
  walk(rows[r], '', cells);
  outRows[r] = cells;
}

// Column order: JavaScript default string sort (UTF-16 code units).
const order = colNames.map((_, i) => i).sort((a, b) =>
  colNames[a] < colNames[b] ? -1 : colNames[a] > colNames[b] ? 1 : 0);
const pos = new Int32Array(colNames.length);
const header = new Array(colNames.length);
for (let i = 0; i < order.length; i++) {
  pos[order[i]] = i;
  header[i] = escapeCell(colNames[order[i]]);
}

const lines = new Array(outRows.length + 1);
lines[0] = header.join(',');
const width = colNames.length;
for (let r = 0; r < outRows.length; r++) {
  const cells = outRows[r];
  if (width === 0) { lines[r + 1] = ''; continue; }
  const line = new Array(width).fill('');
  for (let k = 0; k < cells.length; k += 2) {
    line[pos[cells[k]]] = cells[k + 1];
  }
  lines[r + 1] = line.join(',');
}
writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), lines.join('\n') + '\n');
