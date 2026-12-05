/* อ่าน/เขียนไฟล์ Excel (.xlsx) และ CSV ในเบราว์เซอร์ ไม่ส่งไฟล์ออกนอกเครื่อง */
(function () {
  const SC = window.SC;

  /* ---------- zip ---------- */
  async function unzip(buf) {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength); const dec = new TextDecoder();
    let eocd = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('not zip');
    const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const files = {};
    for (let k = 0; k < n; k++) {
      const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      files[dec.decode(buf.subarray(p + 46, p + 46 + nl)).replace(/^\//, '')] = { meth, csz, off }; p += 46 + nl + el + cl;
    }
    const read = async (name) => {
      const f = files[name]; if (!f) return '';
      const start = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true); const data = buf.subarray(start, start + f.csz);
      if (f.meth === 0) return dec.decode(data);
      return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    };
    const readBytes = async (name) => {
      const f = files[name]; if (!f) return null;
      const start = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true); const data = buf.subarray(start, start + f.csz);
      if (f.meth === 0) return data.slice();
      return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    };
    return { files, read, readBytes };
  }
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {
    const enc = new TextEncoder(); const parts = [], central = []; let off = 0;
    for (const [name, data] of files) {
      const nb = enc.encode(name), db = enc.encode(data), crc = crc32(db);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, db.length, true); h.setUint32(22, db.length, true); h.setUint16(26, nb.length, true);
      parts.push(new Uint8Array(h.buffer), nb, db);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, db.length, true); c.setUint32(24, db.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nb); off += 30 + nb.length + db.length;
    }
    const csize = central.reduce((s, x) => s + x.length, 0); const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  /* ---------- อ่าน .xlsx ---------- */
  const xml = (t) => new DOMParser().parseFromString(t, 'application/xml');
  const tags = (node, name) => [...node.getElementsByTagName(name)];
  const colIdx = (ref) => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  const DATE_IDS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);
  const serialDate = (v) => { const ms = Math.round((v - 25569) * 864e5); const d = new Date(ms); const ymd = d.toISOString().slice(0, 10); const frac = v % 1; return frac ? ymd + ' ' + d.toISOString().slice(11, 16) : ymd; };
  const numStr = (v) => { const x = +v; if (!isFinite(x)) return v; return String(Math.abs(x) >= 1e15 ? v : +x.toPrecision(15)); };

  async function readXLSX(buf) {
    const z = await unzip(buf);
    const ss = z.files['xl/sharedStrings.xml'] ? tags(xml(await z.read('xl/sharedStrings.xml')), 'si').map(si => tags(si, 't').filter(t => t.parentNode.nodeName !== 'rPh').map(t => t.textContent).join('')) : [];
    // หาแผ่นงานแรก
    let sheetPath = 'xl/worksheets/sheet1.xml';
    try {
      const wb = xml(await z.read('xl/workbook.xml')); const first = tags(wb, 'sheet')[0];
      const rid = first && (first.getAttribute('r:id') || first.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
      const rels = xml(await z.read('xl/_rels/workbook.xml.rels'));
      const rel = tags(rels, 'Relationship').find(r => r.getAttribute('Id') === rid);
      if (rel) { const t = rel.getAttribute('Target'); sheetPath = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, ''); }
    } catch (e) {}
    if (!z.files[sheetPath]) sheetPath = Object.keys(z.files).filter(k => /^xl\/worksheets\/[^/]+\.xml$/.test(k)).sort()[0];
    if (!sheetPath) throw new Error('no sheet');
    // รูปแบบวันที่
    const dateStyle = new Set();
    try {
      const st = xml(await z.read('xl/styles.xml')); const custom = {};
      tags(st, 'numFmt').forEach(f => custom[+f.getAttribute('numFmtId')] = f.getAttribute('formatCode') || '');
      const xfs = st.getElementsByTagName('cellXfs')[0];
      if (xfs) tags(xfs, 'xf').forEach((xf, i) => { const id = +xf.getAttribute('numFmtId'); const code = (custom[id] || '').replace(/"[^"]*"|\[[^\]]*\]/g, ''); if (DATE_IDS.has(id) || (custom[id] && /[dy]/i.test(code) && !/^[#0.,%\s]*$/.test(code))) dateStyle.add(i); });
    } catch (e) {}
    const doc = xml(await z.read(sheetPath)); const out = [];
    tags(doc, 'row').forEach((row, ri) => {
      const r = +row.getAttribute('r') || ri + 1; const cells = [];
      tags(row, 'c').forEach((c, ci) => {
        const ref = c.getAttribute('r'); const i = ref ? colIdx(ref) : ci; const t = c.getAttribute('t'); const v = c.getElementsByTagName('v')[0]?.textContent ?? '';
        let val;
        if (t === 's') val = ss[+v] ?? '';
        else if (t === 'inlineStr') val = tags(c, 't').map(x => x.textContent).join('');
        else if (t === 'b') val = v === '1' ? 'TRUE' : 'FALSE';
        else if (t === 'str' || t === 'e') val = v;
        else val = v === '' ? '' : dateStyle.has(+c.getAttribute('s')) ? serialDate(+v) : numStr(v);
        cells[i] = val;
      });
      out[r - 1] = Array.from(cells, x => x ?? '');
    });
    return Array.from(out, x => x || []);
  }

  /* ไฟล์ .xls ที่จริงเป็น XML (Excel 2003) หรือ HTML ซึ่งระบบนี้และหลายระบบส่งออก */
  function readXMLorHTML(text) {
    if (/urn:schemas-microsoft-com:office:spreadsheet/.test(text)) {
      const doc = xml(text); const ws = tags(doc, 'Worksheet')[0] || doc;
      return tags(ws, 'Row').map(r => { const out = []; let i = 0; tags(r, 'Cell').forEach(c => { const ix = c.getAttribute('ss:Index'); if (ix) i = +ix - 1; out[i++] = c.getElementsByTagName('Data')[0]?.textContent ?? ''; }); return Array.from(out, x => x ?? ''); });
    }
    const doc = new DOMParser().parseFromString(text, 'text/html');
    return [...doc.querySelectorAll('tr')].map(tr => [...tr.children].map(td => td.textContent.trim()));
  }

  function decodeText(buf) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, ''); }
    catch (e) { try { return new TextDecoder('windows-874').decode(buf); } catch (e2) { return new TextDecoder().decode(buf); } }
  }

  const clean = (rows) => rows.map(r => r.map(v => String(v ?? '').replace(/ /g, ' ').trim())).filter(r => r.some(v => v !== ''));

  /* อ่านไฟล์เป็นตาราง (แถว × คอลัมน์) */
  SC.readSheet = async function (file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    if (buf[0] === 0x50 && buf[1] === 0x4b) { // PK = zip (.xlsx)
      try { return clean(await readXLSX(buf)); } catch (e) { console.warn(e); throw new Error('อ่านไฟล์ Excel นี้ไม่ได้ ลองเปิดใน Excel แล้วบันทึกเป็น .xlsx ใหม่'); }
    }
    if (buf[0] === 0xD0 && buf[1] === 0xCF && buf[2] === 0x11 && buf[3] === 0xE0) throw new Error('ไฟล์ .xls รุ่นเก่า (Excel 97–2003) อ่านโดยตรงไม่ได้ กรุณาเปิดใน Excel แล้วเลือก บันทึกเป็น › Excel Workbook (.xlsx)');
    const text = decodeText(buf);
    if (/^\s*<(\?xml|html|table|!doctype)/i.test(text)) return clean(readXMLorHTML(text));
    return clean(SC.parseCSV(text));
  };
  /* สำหรับหน้าที่รับข้อความ CSV: แปลงไฟล์ Excel เป็น CSV ก่อน */
  const csvCell = (v) => /[",\n\t]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  SC.fileText = async function (file) {
    try { const rows = await SC.readSheet(file); return rows.map(r => r.map(csvCell).join(',')).join('\n'); }
    catch (e) { SC.toast(e.message, 'err'); throw e; }
  };
  SC.SHEET_ACCEPT = '.xlsx,.xls,.csv,.txt';
  SC.unzip = unzip;

  /* ---------- เขียน .xlsx ---------- */
  const X = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const colName = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  SC.xlsxBlob = function (rows, sheet = 'Sheet1') {
    const widths = []; rows.forEach(r => r.forEach((v, i) => { const l = String(v ?? '').length; widths[i] = Math.min(60, Math.max(widths[i] || 8, l + 2)); }));
    const body = rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => { const ref = colName(ci) + (ri + 1); const st = ri === 0 ? ' s="1"' : '';
      if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${st}><v>${v}</v></c>`;
      if (v == null || v === '') return '';
      return `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${X(v)}</t></is></c>`; }).join('')}</row>`).join('');
    const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">${rows.length > 1 ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : ''}</sheetView></sheetViews>${widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w || 10}" customWidth="1"/>`).join('')}</cols>` : ''}<sheetData>${body}</sheetData></worksheet>`;
    const safe = X(String(sheet).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Sheet1');
    return zip([
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${safe}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Tahoma"/></font><font><b/><sz val="11"/><name val="Tahoma"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8F0FB"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
      ['xl/worksheets/sheet1.xml', sheetXml],
    ]);
  };
  SC.downloadXLSX = function (name, rows, sheet) {
    name = String(name).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-') + '.xlsx';
    const a = document.createElement('a'); a.href = URL.createObjectURL(SC.xlsxBlob(rows, sheet)); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  };
})();
