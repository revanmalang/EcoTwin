export type Cell = string | number;
const enc = new TextEncoder();
const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b: Uint8Array) => (b.reduce((c, x) => TABLE[(c ^ x) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;
const le = (...v: [number, number][]) => v.flatMap(([n, s]) => Array.from({ length: s }, (_, i) => (n >>> (8 * i)) & 255));
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ZIP tanpa kompresi agar tidak perlu pustaka tambahan
function zip(files: [string, string][]) {
  const parts: number[][] = [], dir: number[][] = [];
  let at = 0;
  for (const [name, text] of files) {
    const n = enc.encode(name), d = enc.encode(text), meta: [number, number][] = [[20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [crc(d), 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
    const local = [...le([0x04034b50, 4], ...meta), ...n];
    dir.push([...le([0x02014b50, 4], [20, 2], ...meta, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), ...n]);
    parts.push(local, Array.from(d));
    at += local.length + d.length;
  }
  const size = dir.reduce((a, x) => a + x.length, 0);
  return new Uint8Array([...parts, ...dir, le([0x06054b50, 4], [0, 4], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2])].flat());
}

const col = (i: number): string => (i < 26 ? "" : col(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));

export function xlsx(file: string, sheets: { name: string; rows: Cell[][] }[]) {
  const X = '<?xml version="1.0" encoding="UTF-8"?>', R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", M = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", CT = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  const sheet = (rows: Cell[][]) => `${X}<worksheet xmlns="${M}"><cols><col min="1" max="30" width="20" customWidth="1"/></cols><sheetData>${rows.map((r, y) => `<row r="${y + 1}">${r.map((c, x) => { const ref = col(x) + (y + 1), s = y ? "" : ' s="1"'; return typeof c === "number" && isFinite(c) ? `<c r="${ref}"${s}><v>${c}</v></c>` : `<c r="${ref}"${s} t="inlineStr"><is><t>${esc(String(c))}</t></is></c>`; }).join("")}</row>`).join("")}</sheetData></worksheet>`;
  const data = zip([
    ["[Content_Types].xml", `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${CT}.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId99" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `${X}<styleSheet xmlns="${M}"><fonts count="2"><font/><font><b/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`],
    ...sheets.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheet(s.rows)]),
  ]);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: `${CT}.sheet` }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
