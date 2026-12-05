/* ส่วนเพิ่มชุดที่ 4: นำเข้าแผนการสอนจาก Google Sheets/CSV, ส่งออก Word/PowerPoint/PNG, เกม SPU SANOOK, ทายธงชาติ, เกมภาษา */
(function () {
  const { ic, $, $$, esc, fmtDate, today, uid, toast, modal, D, course, courseAssign, route, save, pageHead, parseCSV, exportRows } = window.SC;
  const FONT = 'Leelawadee UI';
  const xe = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* ---------- ZIP (STORE) สำหรับสร้าง .docx / .pptx ในเบราว์เซอร์ ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {
    const enc = new TextEncoder(); const parts = []; const central = []; let off = 0;
    for (const [name, data] of files) {
      const nb = enc.encode(name), db = typeof data === 'string' ? enc.encode(data) : data, crc = crc32(db);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint32(14, crc, true); h.setUint32(18, db.length, true); h.setUint32(22, db.length, true); h.setUint16(26, nb.length, true);
      parts.push(new Uint8Array(h.buffer), nb, db);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, db.length, true); c.setUint32(24, db.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nb); off += 30 + nb.length + db.length;
    }
    const csize = central.reduce((s, x) => s + x.length, 0); const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(e.buffer)]);
  }
  const saveBlob = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1500); };
  const safeName = (s) => String(s).replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 60);

  /* ---------- DOCX ---------- */
  const W = {
    run: (t, o = {}) => `<w:r><w:rPr><w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/>${o.b ? '<w:b/><w:bCs/>' : ''}${o.color ? `<w:color w:val="${o.color}"/>` : ''}<w:sz w:val="${(o.sz || 11) * 2}"/><w:szCs w:val="${(o.sz || 11) * 2}"/></w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`,
    p: (t, o = {}) => `<w:p><w:pPr><w:spacing w:before="${o.before ?? 0}" w:after="${o.after ?? 120}"/>${o.align ? `<w:jc w:val="${o.align}"/>` : ''}</w:pPr>${W.run(t, o)}</w:p>`,
    table(head, rows, widths) {
      const tw = widths.reduce((a, b) => a + b, 0); const cell = (t, w, hd, al) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${hd ? '<w:shd w:val="clear" w:color="auto" w:fill="0B1F3A"/>' : ''}</w:tcPr><w:p><w:pPr><w:spacing w:before="40" w:after="40"/>${al ? `<w:jc w:val="${al}"/>` : ''}</w:pPr>${W.run(t, { sz: 10, b: hd, color: hd ? 'FFFFFF' : null })}</w:p></w:tc>`;
      const B = (k) => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="C9D6EA"/>`;
      return `<w:tbl><w:tblPr><w:tblW w:w="${tw}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(B).join('')}</w:tblBorders><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>
        <w:tr><w:trPr><w:tblHeader/></w:trPr>${head.map((h, i) => cell(h, widths[i], true)).join('')}</w:tr>${rows.map(r => `<w:tr>${r.map((v, i) => cell(v, widths[i], false, typeof v === 'number' ? 'right' : null)).join('')}</w:tr>`).join('')}</w:tbl>${W.p('', { after: 60 })}`;
    },
  };
  function docx(bodyXml, name, landscape) {
    const [w, h] = landscape ? [16838, 11906] : [11906, 16838];
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${bodyXml}<w:sectPr><w:pgSz w:w="${w}" w:h="${h}"${landscape ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    saveBlob(zip([
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/document.xml', doc]]), name);
  }

  /* ---------- PPTX ---------- */
  const EMU = 12700; // 1pt
  const P = {
    sp(id, x, y, w, h, o = {}) {
      const fill = o.fill ? `<a:solidFill><a:srgbClr val="${o.fill}"/></a:solidFill>` : '<a:noFill/>';
      const paras = (o.lines || []).map(l => `<a:p><a:pPr algn="${l.align || o.align || 'l'}"/><a:r><a:rPr lang="th-TH" sz="${(l.sz || 18) * 100}" b="${l.b ? 1 : 0}" dirty="0"><a:solidFill><a:srgbClr val="${l.color || '0F1D33'}"/></a:solidFill><a:latin typeface="${FONT}"/><a:cs typeface="${FONT}"/></a:rPr><a:t>${xe(l.t)}</a:t></a:r></a:p>`).join('') || '<a:p><a:endParaRPr lang="th-TH"/></a:p>';
      return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Shape ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${Math.round(x * EMU)}" y="${Math.round(y * EMU)}"/><a:ext cx="${Math.round(w * EMU)}" cy="${Math.round(h * EMU)}"/></a:xfrm><a:prstGeom prst="${o.geom || 'rect'}"><a:avLst/></a:prstGeom>${fill}${o.line ? `<a:ln w="9525"><a:solidFill><a:srgbClr val="${o.line}"/></a:solidFill></a:ln>` : '<a:ln><a:noFill/></a:ln>'}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="${(o.pad ?? 8) * EMU}" tIns="${(o.pad ?? 4) * EMU}" rIns="${(o.pad ?? 8) * EMU}" bIns="${(o.pad ?? 4) * EMU}" anchor="${o.anchor || 't'}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${paras}</p:txBody></p:sp>`;
    },
    slide: (shapes) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`,
  };
  const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  const REL = (rels) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.map(([id, t, tg]) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${t}" Target="${tg}"/>`).join('')}</Relationships>`;
  const THEME = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="SPU"><a:themeElements><a:clrScheme name="SPU"><a:dk1><a:srgbClr val="0F1D33"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="0B1F3A"/></a:dk2><a:lt2><a:srgbClr val="F4F7FB"/></a:lt2><a:accent1><a:srgbClr val="1E4FA8"/></a:accent1><a:accent2><a:srgbClr val="2563C9"/></a:accent2><a:accent3><a:srgbClr val="C9A961"/></a:accent3><a:accent4><a:srgbClr val="1F8A5B"/></a:accent4><a:accent5><a:srgbClr val="B7791F"/></a:accent5><a:accent6><a:srgbClr val="C0392B"/></a:accent6><a:hlink><a:srgbClr val="2563C9"/></a:hlink><a:folHlink><a:srgbClr val="1B3F75"/></a:folHlink></a:clrScheme><a:fontScheme name="SPU"><a:majorFont><a:latin typeface="${FONT}"/><a:ea typeface=""/><a:cs typeface="${FONT}"/></a:majorFont><a:minorFont><a:latin typeface="${FONT}"/><a:ea typeface=""/><a:cs typeface="${FONT}"/></a:minorFont></a:fontScheme><a:fmtScheme name="SPU"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
  const EMPTY_TREE = '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree>';
  function pptx(slides, name) {
    const n = slides.length; const files = [
      ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>${slides.map((_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', REL([['rId1', 'officeDocument', 'ppt/presentation.xml']])],
      ['ppt/presentation.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation ${NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`).join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`],
      ['ppt/_rels/presentation.xml.rels', REL([['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'], ['rId2', 'theme', 'theme/theme1.xml'], ...slides.map((_, i) => [`rId${i + 3}`, 'slide', `slides/slide${i + 1}.xml`])])],
      ['ppt/slideMasters/slideMaster1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster ${NS}><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="F4F7FB"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>${EMPTY_TREE}</p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`],
      ['ppt/slideMasters/_rels/slideMaster1.xml.rels', REL([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'theme', '../theme/theme1.xml']])],
      ['ppt/slideLayouts/slideLayout1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Blank">${EMPTY_TREE}</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`],
      ['ppt/slideLayouts/_rels/slideLayout1.xml.rels', REL([['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml']])],
      ['ppt/theme/theme1.xml', THEME],
      ...slides.flatMap((s, i) => [[`ppt/slides/slide${i + 1}.xml`, P.slide(s)], [`ppt/slides/_rels/slide${i + 1}.xml.rels`, REL([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml']])]])];
    saveBlob(zip(files), name); return n;
  }

  /* ---------- ส่งออกรายงานเกรด ---------- */
  const GCOL = { A: '1F7A4D', 'B+': '2E9460', B: '4FA66A', 'C+': '8C7320', C: '9A5F10', 'D+': 'D46A2C', D: 'C24E2C', F: 'B42318' };
  window.SC.reportExport = (kind, d) => {
    const pct = (n) => d.done ? (n / d.done * 100).toFixed(1) : '0.0'; const passR = d.done ? (d.pass / d.done * 100).toFixed(1) + '%' : '–';
    const scope = d.cids.map(id => { const c = course(id); return `${c.code} กลุ่ม ${c.section}`; }).join(', '); const term = course(d.cids[0])?.term || '';
    const fname = `รายงานเกรด-${safeName(d.title)}`;
    if (kind === 'doc') {
      let body = W.p('มหาวิทยาลัยศรีปทุม · SPU SmartClass', { sz: 10, color: '5B6B82' }) + W.p(`รายงานผลการเรียน ${d.title}`, { sz: 20, b: true, color: '0B1F3A', after: 60 }) + W.p(`${scope} · ภาคการศึกษา ${term} · ออกรายงาน ${fmtDate(today())}`, { sz: 11, color: '5B6B82', after: 240 });
      body += W.p('สรุปภาพรวม', { sz: 14, b: true, color: '1E4FA8' }) + W.table(['ตัวชี้วัด', 'ค่า'], [['นักศึกษาทั้งหมด', `${d.rows.length} คน`], ['ผู้มีผลครบ (ฐานคำนวณ)', `${d.done} คน`], ['คะแนนไม่ครบ (ไม่นำมาคิดเกรด)', `${d.inc} คน`], ['คะแนนเฉลี่ย', d.avg.toFixed(1) + '%'], ['อัตราผ่าน (D ขึ้นไป)', `${passR} (${d.pass}/${d.done})`]], [6000, 3600]);
      body += W.p('สัดส่วนเกรด', { sz: 14, b: true, color: '1E4FA8', before: 120 }) + W.table(['เกรด', 'จำนวน (คน)', 'ร้อยละ'], d.GRADES.map(g => [g, d.dist[g], +pct(d.dist[g])]), [3200, 3200, 3200]);
      if (d.comps.length) body += W.p('องค์ประกอบคะแนน', { sz: 14, b: true, color: '1E4FA8', before: 120 }) + W.table(['งาน', 'คะแนนเต็ม', 'น้ำหนัก (%)'], d.comps.map(a => [a.title, a.max, a.weight]), [6000, 1800, 1800]);
      body += W.p('ผลรายบุคคล', { sz: 14, b: true, color: '1E4FA8', before: 120 }) + W.table(['รหัส', 'ชื่อ–นามสกุล', 'รายวิชา', 'ร้อยละ', 'เกรด'], d.rows.map(r => [r.s.id, r.s.name, course(r.cid).code, +r.pct.toFixed(1), r.complete ? r.grade : 'ไม่ครบ']), [1500, 3700, 1500, 1400, 1500]);
      body += W.p('ลงชื่อ ........................................ อาจารย์ผู้สอน', { before: 480, align: 'right' }) + W.p('วันที่ ........................................', { align: 'right' });
      docx(body, fname + '.docx'); toast('ส่งออกไฟล์ Word แล้ว');
    } else if (kind === 'ppt') {
      const slides = []; let id = 2; const N = () => id++;
      slides.push([P.sp(N(), 0, 0, 960, 540, { fill: '0B1F3A' }), P.sp(N(), 60, 60, 120, 4, { fill: 'C9A961' }), P.sp(N(), 60, 170, 840, 140, { lines: [{ t: 'รายงานผลการเรียน', sz: 20, color: 'C7D7F0' }, { t: d.title, sz: 44, b: true, color: 'FFFFFF' }] }), P.sp(N(), 60, 330, 840, 80, { lines: [{ t: scope, sz: 18, color: 'C7D7F0' }, { t: `ภาคการศึกษา ${term} · ${fmtDate(today())}`, sz: 16, color: '8FA3C2' }] }), P.sp(N(), 60, 470, 600, 30, { lines: [{ t: 'SPU SmartClass · มหาวิทยาลัยศรีปทุม', sz: 12, color: '8FA3C2' }] })]);
      id = 2; const kp = [['นักศึกษาทั้งหมด', `${d.rows.length}`, `${d.cids.length} รายวิชา/กลุ่ม`], ['ผู้มีผลครบ', `${d.done}`, `ไม่ครบ ${d.inc} คน`], ['คะแนนเฉลี่ย', d.avg.toFixed(1) + '%', 'เฉพาะผู้มีผลครบ'], ['อัตราผ่าน', passR, `ผ่าน ${d.pass} จาก ${d.done} คน`]];
      slides.push([P.sp(N(), 48, 36, 864, 50, { lines: [{ t: 'ภาพรวมผลการเรียน', sz: 28, b: true, color: '0B1F3A' }] }), P.sp(N(), 48, 92, 60, 3, { fill: 'C9A961' }), ...kp.map(([l, v, h], i) => P.sp(N(), 48 + i * 222, 150, 198, 190, { fill: 'FFFFFF', line: 'DCE5F0', geom: 'roundRect', pad: 16, lines: [{ t: l, sz: 14, color: '5B6B82' }, { t: v, sz: 40, b: true, color: '0B1F3A' }, { t: h, sz: 12, color: '8A99AE' }] })), P.sp(N(), 48, 380, 864, 90, { fill: 'E3EFFC', geom: 'roundRect', pad: 16, anchor: 'ctr', lines: [{ t: 'เกรดคิดจากคะแนนถ่วงน้ำหนักเป็นร้อยละตามเกณฑ์ของรายวิชา ผู้ที่มีคะแนนไม่ครบทุกงานไม่นับรวมในสัดส่วนเกรดและอัตราผ่าน', sz: 14, color: '12305A' }] })]);
      id = 2; const mx = Math.max(1, ...Object.values(d.dist)); const bw = 72, gap = 28, x0 = 96, base = 440, hmax = 270;
      slides.push([P.sp(N(), 48, 36, 864, 50, { lines: [{ t: 'สัดส่วนเกรด', sz: 28, b: true, color: '0B1F3A' }] }), P.sp(N(), 48, 92, 60, 3, { fill: 'C9A961' }), P.sp(N(), 600, 44, 312, 40, { lines: [{ t: `ฐานคำนวณ: ผู้มีผลครบ ${d.done} คน`, sz: 13, color: '5B6B82', align: 'r' }] }), P.sp(N(), 72, base, 816, 2, { fill: 'C9D6EA' }),
        ...d.GRADES.flatMap((g, i) => { const h = Math.max(2, d.dist[g] / mx * hmax); const x = x0 + i * (bw + gap); return [P.sp(N(), x, base - h, bw, h, { fill: GCOL[g] }), P.sp(N(), x - 10, base - h - 34, bw + 20, 30, { lines: [{ t: String(d.dist[g]), sz: 16, b: true, color: '0B1F3A', align: 'ctr' }] }), P.sp(N(), x - 10, base + 6, bw + 20, 30, { lines: [{ t: g, sz: 18, b: true, color: '0B1F3A', align: 'ctr' }] }), P.sp(N(), x - 10, base + 34, bw + 20, 26, { lines: [{ t: pct(d.dist[g]) + '%', sz: 12, color: '5B6B82', align: 'ctr' }] })]; })]);
      if (d.comps.length) { id = 2; const rh = Math.min(44, 340 / (d.comps.length + 1)); const cols = [[48, 560, 'งาน'], [608, 150, 'คะแนนเต็ม'], [758, 154, 'น้ำหนัก']];
        slides.push([P.sp(N(), 48, 36, 864, 50, { lines: [{ t: 'องค์ประกอบคะแนน', sz: 28, b: true, color: '0B1F3A' }] }), P.sp(N(), 48, 92, 60, 3, { fill: 'C9A961' }),
          ...cols.map(([x, w, t]) => P.sp(N(), x, 120, w, rh, { fill: '0B1F3A', anchor: 'ctr', lines: [{ t, sz: 14, b: true, color: 'FFFFFF', align: x > 48 ? 'r' : 'l' }] })),
          ...d.comps.flatMap((a, r) => [[a.title, 'l'], [String(a.max), 'r'], [a.weight + '%', 'r']].map(([t, al], k) => P.sp(N(), cols[k][0], 120 + (r + 1) * rh, cols[k][1], rh, { fill: r % 2 ? 'F2F7FD' : 'FFFFFF', line: 'EAF0F7', anchor: 'ctr', lines: [{ t, sz: 14, color: '0F1D33', align: al }] })))]); }
      pptx(slides, fname + '.pptx'); toast('ส่งออกไฟล์ PowerPoint แล้ว');
    } else {
      const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 900; const g = cv.getContext('2d'); const F = '"IBM Plex Sans Thai","Noto Sans Thai",Tahoma,sans-serif';
      g.fillStyle = '#F4F7FB'; g.fillRect(0, 0, 1600, 900); const grd = g.createLinearGradient(0, 0, 1600, 0); grd.addColorStop(0, '#0B1F3A'); grd.addColorStop(1, '#1E4FA8'); g.fillStyle = grd; g.fillRect(0, 0, 1600, 150); g.fillStyle = '#C9A961'; g.fillRect(0, 150, 1600, 5);
      g.fillStyle = '#fff'; g.font = `600 46px ${F}`; g.fillText('สัดส่วนเกรด · ' + d.title, 64, 80); g.fillStyle = '#C7D7F0'; g.font = `400 24px ${F}`; g.fillText(`${scope.slice(0, 70)} · ${term} · ฐานคำนวณ ${d.done} คน`, 64, 122);
      const kp = [['คะแนนเฉลี่ย', d.avg.toFixed(1) + '%'], ['อัตราผ่าน', passR], ['ผู้มีผลครบ', d.done + ' คน'], ['คะแนนไม่ครบ', d.inc + ' คน']];
      kp.forEach(([l, v], i) => { const y = 200 + i * 160; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(1180, y, 360, 136, 18); g.fill(); g.strokeStyle = '#DCE5F0'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#5B6B82'; g.font = `400 24px ${F}`; g.fillText(l, 1210, y + 46); g.fillStyle = '#0B1F3A'; g.font = `600 48px ${F}`; g.fillText(v, 1210, y + 106); });
      const mx = Math.max(1, ...Object.values(d.dist)); const base = 780, hmax = 500, bw = 100, gap = 34, x0 = 80; g.fillStyle = '#C9D6EA'; g.fillRect(60, base, 1080, 3);
      d.GRADES.forEach((gr, i) => { const h = Math.max(3, d.dist[gr] / mx * hmax), x = x0 + i * (bw + gap); g.fillStyle = '#' + GCOL[gr]; g.beginPath(); g.roundRect(x, base - h, bw, h, [10, 10, 0, 0]); g.fill(); g.textAlign = 'center'; g.fillStyle = '#0B1F3A'; g.font = `600 30px ${F}`; g.fillText(d.dist[gr], x + bw / 2, base - h - 14); g.font = `600 32px ${F}`; g.fillText(gr, x + bw / 2, base + 44); g.fillStyle = '#5B6B82'; g.font = `400 22px ${F}`; g.fillText(pct(d.dist[gr]) + '%', x + bw / 2, base + 78); g.textAlign = 'left'; });
      g.fillStyle = '#8A99AE'; g.font = `400 20px ${F}`; g.textAlign = 'right'; g.fillText('SPU SmartClass · ' + fmtDate(today()), 1540, 870); g.textAlign = 'left';
      cv.toBlob(b => { saveBlob(b, fname + '.png'); toast('ดาวน์โหลดภาพ PNG แล้ว'); }, 'image/png');
    }
  };

  /* ---------- ส่งออกแผนการสอนเป็น Word ---------- */
  window.SC.planDoc = (c) => {
    const pl = D().plan[c.id];
    let body = W.p('มหาวิทยาลัยศรีปทุม · SPU SmartClass', { sz: 10, color: '5B6B82' }) + W.p(`แผนการสอน ${c.code} ${c.name}`, { sz: 18, b: true, color: '0B1F3A', after: 60 }) + W.p(`กลุ่มเรียน ${c.section} · ภาคการศึกษา ${c.term} · รูปแบบ ${c.mode} · ${fmtDate(c.start)} – ${fmtDate(c.end)}`, { color: '5B6B82', after: 240 });
    body += W.table(['สัปดาห์', 'วันที่', 'หัวข้อ', 'กิจกรรม/งานประเมิน', 'สื่อ', 'สถานะ'], pl.map(p => [p.week, fmtDate(p.date), p.topic, p.activity || '', p.media || '', p.status || '']), [900, 1700, 4200, 3300, 2200, 1500]);
    const as = courseAssign(c.id); if (as.length) body += W.p('งานและการประเมิน', { sz: 14, b: true, color: '1E4FA8', before: 160 }) + W.table(['หัวข้อ', 'ประเภท', 'กำหนดส่ง', 'คะแนนเต็ม', 'น้ำหนัก (%)'], as.map(a => [a.title, a.type === 'group' ? 'กลุ่ม' : 'เดี่ยว', fmtDate(a.due), a.max, a.weight]), [6000, 1500, 2400, 1900, 1900]);
    docx(body, `แผนการสอน-${safeName(c.code + '-' + c.section)}.docx`, true); toast('ส่งออกแผนการสอนเป็น Word แล้ว');
  };

  /* ---------- นำเข้าแผนการสอนจาก Google Sheets / Drive / CSV ---------- */
  function sheetCsvUrl(u) {
    let m = u.match(/docs\.google\.com\/spreadsheets\/d\/e\/([\w-]+)/); if (m) return `https://docs.google.com/spreadsheets/d/e/${m[1]}/pub?output=csv${(u.match(/[#&?]gid=(\d+)/) || [])[1] ? '&gid=' + u.match(/[#&?]gid=(\d+)/)[1] : ''}`;
    m = u.match(/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/); if (m) { const gid = (u.match(/[#&?]gid=(\d+)/) || [])[1]; return `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv${gid ? '&gid=' + gid : ''}`; }
    m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*id=)([\w-]+)/); if (m) return `https://drive.google.com/uc?export=download&id=${m[1]}`;
    return null;
  }
  function parseDate(s) {
    s = String(s || '').trim(); let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); let y, mo, d;
    if (m) [, y, mo, d] = m; else if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/))) [, d, mo, y] = m; else return null;
    y = +y; if (y < 100) y += y > 50 ? 2500 : 2000; if (y > 2400) y -= 543; const dt = new Date(y, +mo - 1, +d); if (isNaN(dt) || dt.getMonth() !== +mo - 1) return null;
    return `${y}-${String(+mo).padStart(2, '0')}-${String(+d).padStart(2, '0')}`;
  }
  window.SC.importPlan = (c, done) => {
    let rows = [];
    modal({ title: 'นำเข้าแผนการสอน', wide: true, body: `<div class="seg mb" role="tablist"><button class="on" data-src="slides">ไฟล์สไลด์การสอน</button><button data-src="link">ลิงก์ Google Sheets / Drive</button><button data-src="file">ไฟล์ Excel / CSV</button><button data-src="paste">วางข้อมูล</button></div>
      <div data-pane="slides"><div class="field"><label for="sf">ไฟล์สไลด์ (.pptx, .pdf) หรือไฟล์ .zip ของทั้งโฟลเดอร์</label><input class="input" type="file" id="sf" multiple accept=".pptx,.ppsx,.pdf,.ppt,.zip"><div class="help">เลือกได้หลายไฟล์พร้อมกัน ถ้าสไลด์อยู่ในโฟลเดอร์ Google Drive ให้คลิกขวาที่โฟลเดอร์ › ดาวน์โหลด จะได้ไฟล์ .zip แล้วเลือกไฟล์นั้นได้เลย · ระบบอ่านสัปดาห์จากชื่อไฟล์ (เช่น Week 3, สัปดาห์ที่ 3, บทที่ 3) และอ่านหัวข้อจากสไลด์หน้าแรก ช่องที่หาไม่ได้จะเว้นว่างไว้ให้เติมทีหลัง</div></div><div id="spv"></div></div>
      <div data-pane="link" hidden><div class="field"><label for="gl">ลิงก์ Google Sheets หรือไฟล์ CSV บน Google Drive</label><div class="row"><input class="input grow" id="gl" placeholder="https://docs.google.com/spreadsheets/d/..."><button class="btn btn-soft" id="fetch">ดึงข้อมูล</button></div><div class="help">ตั้งค่าแชร์เป็น “ทุกคนที่มีลิงก์ดูได้” หรือใช้ ไฟล์ › แชร์ › เผยแพร่ไปยังเว็บ (CSV) ถ้าดึงไม่ได้ ให้ดาวน์โหลดเป็น Excel หรือ CSV แล้วใช้แท็บไฟล์</div></div></div>
      <div data-pane="file" hidden><div class="field"><label for="pf">ไฟล์ Excel (.xlsx) หรือ CSV</label><input class="input" type="file" id="pf" accept=".xlsx,.xls,.csv,.txt"></div></div>
      <div data-pane="paste" hidden><div class="field"><label for="pp">วางจาก Google Sheets หรือ Excel (คัดลอกทั้งตาราง)</label><textarea class="input" id="pp" style="min-height:120px" placeholder="1&#9;10/11/2569&#9;แนะนำรายวิชา&#9;ปฐมนิเทศ&#9;สไลด์บทที่ 1"></textarea></div></div>
      <div class="note small mb" id="colNote" hidden>คอลัมน์: <b>สัปดาห์, วันที่, หัวข้อ, กิจกรรม/งานประเมิน, สื่อ</b> · วันที่ใช้ได้ทั้ง 2026-11-10 และ 10/11/2569 · แถวหัวตารางจะถูกข้ามอัตโนมัติ</div>
      <div id="pv"></div><div class="field mt-s"><label>วิธีนำเข้า</label><select class="input" id="how"><option value="merge">รวมกับแผนเดิม (สัปดาห์ซ้ำจะถูกแทนที่)</option><option value="replace">แทนที่แผนเดิมทั้งหมด</option></select></div>`,
      foot: `<button class="btn btn-ghost" id="tpl">${ic('download')}แม่แบบ Excel</button><span class="grow"></span><button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok" disabled>นำเข้า</button>`,
      onMount: (el, close) => {
        $$('[data-src]', el).forEach(b => b.onclick = () => { $$('[data-src]', el).forEach(x => x.classList.toggle('on', x === b)); $$('[data-pane]', el).forEach(p => p.hidden = p.dataset.pane !== b.dataset.src); $('#colNote', el).hidden = b.dataset.src === 'slides'; $('#pv', el).hidden = b.dataset.src === 'slides'; rows = []; $('#ok', el).disabled = true; if (b.dataset.src === 'slides' && srows.length) syncSlides(); });
        /* ---- จากไฟล์สไลด์ ---- */
        let srows = [];
        const wkDate = (w) => { const st = c.start || today(); const d = new Date(st + 'T00:00'); d.setDate(d.getDate() + (w - 1) * 7); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
        function syncSlides() {
          const pick = srows.filter(r => r.on && r.week > 0 && r.week < 60); const by = new Map();
          pick.forEach(r => { const g = by.get(r.week); if (!g) by.set(r.week, { ...r, media: 'สไลด์: ' + r.file }); else { if (r.topic && !g.topic.includes(r.topic)) g.topic = [g.topic, r.topic].filter(Boolean).join(' / '); if (r.activity) g.activity = [g.activity, r.activity].filter(Boolean).join(', '); g.media += ', ' + r.file; } });
          rows = [...by.values()].map(r => ({ week: r.week, date: r.date || wkDate(r.week), topic: r.topic, activity: r.activity, media: r.media, why: '' }));
          const n = pick.length, all = srows.length; const ok = $('#ok', el); ok.disabled = !rows.length; ok.textContent = rows.length ? `นำเข้า ${rows.length} สัปดาห์` : 'นำเข้า';
          const a = $('#sAll', el); if (a) { a.checked = n === all; a.indeterminate = n > 0 && n < all; }
          const sn = $('#sN', el); if (sn) sn.textContent = n;
        }
        function drawSlides() {
          const blank = srows.filter(r => !r.topic).length;
          $('#spv', el).innerHTML = `<div class="imp-map-head mt"><b>ตรวจและแก้ไขก่อนนำเข้า</b><span class="small muted-text">เลือกแล้ว <b id="sN">0</b> จาก ${srows.length} ไฟล์${blank ? ` · หัวข้อว่าง ${blank} ไฟล์ (เติมตอนนี้หรือทีหลังก็ได้)` : ''}</span></div>
            <div class="table-wrap imp-table" style="max-height:340px"><table class="tbl slide-tbl"><thead><tr><th class="chk"><input type="checkbox" id="sAll" aria-label="เลือกทั้งหมด"></th><th>สัปดาห์</th><th>วันที่</th><th>หัวข้อ</th><th>กิจกรรม</th><th>ไฟล์</th></tr></thead><tbody>${srows.map((r, i) => `<tr><td class="chk"><input type="checkbox" data-s="${i}" ${r.on ? 'checked' : ''} aria-label="เลือก ${esc(r.file)}"></td>
              <td><input class="input input-sm mono" type="number" min="1" max="59" data-f="week" data-i="${i}" value="${r.week}" style="width:64px"><div class="tiny muted-text">${esc(r.weekFrom)}</div></td>
              <td><input class="input input-sm" type="date" data-f="date" data-i="${i}" value="${r.date || wkDate(r.week)}" style="width:140px"></td>
              <td><input class="input input-sm" data-f="topic" data-i="${i}" value="${esc(r.topic)}" placeholder="เว้นไว้เติมทีหลัง" style="min-width:220px"></td>
              <td><input class="input input-sm" data-f="activity" data-i="${i}" value="${esc(r.activity)}" placeholder="–" style="min-width:150px"></td>
              <td class="small"><span class="wrap">${esc(r.file)}</span>${r.slides ? `<div class="tiny muted-text">${r.slides} สไลด์</div>` : ''}${r.note ? `<div class="tiny" style="color:var(--warn-ink)">${esc(r.note)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>
            <div class="help">ไฟล์ที่เป็นสัปดาห์เดียวกันจะรวมเป็นแถวเดียว · วันที่คำนวณจากวันเปิดภาคของรายวิชา แก้ได้</div>`;
          $$('[data-s]', el).forEach(b => b.onchange = () => { srows[+b.dataset.s].on = b.checked; syncSlides(); });
          $$('[data-f]', el).forEach(inp => inp.oninput = () => { const r = srows[+inp.dataset.i]; const f = inp.dataset.f; r[f] = f === 'week' ? parseInt(inp.value, 10) || 0 : inp.value.trim();
            if (f === 'week') { r.weekFrom = 'แก้เอง'; r.date = ''; const d = inp.closest('tr').querySelector('[data-f=date]'); if (r.week > 0) d.value = wkDate(r.week); } syncSlides(); });
          $('#sAll', el).onchange = (e) => { srows.forEach(r => r.on = e.target.checked); $$('[data-s]', el).forEach(b => b.checked = e.target.checked); syncSlides(); };
          syncSlides();
        }
        $('#sf', el).onchange = async (e) => { const fs = [...e.target.files]; if (!fs.length) return;
          $('#spv', el).innerHTML = '<div class="note mt">กำลังอ่านสไลด์…</div>';
          try { const res = await window.SC.readSlides(fs, c, (i, n) => { const x = $('#spv .note', el); if (x) x.textContent = `กำลังอ่านสไลด์ ${i}/${n}…`; });
            if (!res.length) { $('#spv', el).innerHTML = '<div class="note warn mt">ไม่พบไฟล์สไลด์ (.pptx หรือ .pdf) ในที่เลือก</div>'; rows = []; $('#ok', el).disabled = true; return; }
            srows = res.map(r => ({ ...r, on: true, date: '' })); drawSlides();
          } catch (err) { console.warn(err); $('#spv', el).innerHTML = '<div class="note warn mt">อ่านไฟล์นี้ไม่ได้ ถ้าเป็น .zip ขนาดใหญ่มาก ลองแตกไฟล์ก่อนแล้วเลือกไฟล์สไลด์โดยตรง</div>'; } };

        $('#tpl', el).onclick = () => exportRows('plan-template', [['สัปดาห์', 'วันที่', 'หัวข้อ', 'กิจกรรม/งานประเมิน', 'สื่อ'], [1, '10/11/2569', 'แนะนำรายวิชาและภาพรวมการจัดการ', 'ปฐมนิเทศ แบ่งกลุ่ม', 'สไลด์บทที่ 1'], [2, '17/11/2569', 'สภาพแวดล้อมทางธุรกิจ', 'ใบงานที่ 1', 'กรณีศึกษา']], 'xls');
        const preview = (text) => {
          const tab = text.includes('\t') && !text.includes(','); const raw = tab ? text.trim().split(/\r?\n/).map(l => l.split('\t')) : parseCSV(text);
          const data = raw.filter(r => r.some(x => String(x).trim())); if (data.length && !/^\d+$/.test(String(data[0][0]).trim())) data.shift();
          const seen = new Set(); rows = data.map(r => { const wk = parseInt(r[0], 10); const dt = parseDate(r[1]); const topic = String(r[2] || '').trim(); let why = '';
            if (!(wk > 0 && wk < 60)) why = 'สัปดาห์ไม่ถูกต้อง'; else if (!dt) why = 'วันที่ไม่ถูกต้อง'; else if (!topic) why = 'ไม่มีหัวข้อ'; else if (seen.has(wk)) why = 'สัปดาห์ซ้ำในไฟล์'; seen.add(wk);
            return { week: wk, date: dt, topic, activity: String(r[3] || '').trim(), media: String(r[4] || '').trim(), why }; });
          const ok = rows.filter(r => !r.why).length;
          $('#pv', el).innerHTML = rows.length ? `<div class="flex mb small"><span class="badge b-ok">พร้อมนำเข้า ${ok}</span>${rows.length - ok ? `<span class="badge b-bad">ข้อผิดพลาด ${rows.length - ok}</span>` : ''}</div><div class="table-wrap" style="max-height:260px;border:1px solid var(--line);border-radius:10px"><table class="tbl"><thead><tr><th>สัปดาห์</th><th>วันที่</th><th>หัวข้อ</th><th>กิจกรรม</th><th>สื่อ</th><th>ผล</th></tr></thead><tbody>${rows.map(r => `<tr><td class="mono">${r.week || '–'}</td><td class="small">${r.date ? fmtDate(r.date) : '–'}</td><td class="wrap">${esc(r.topic)}</td><td class="wrap small">${esc(r.activity)}</td><td class="small">${esc(r.media)}</td><td>${r.why ? `<span class="badge b-bad">${r.why}</span>` : '<span class="badge b-ok">ผ่าน</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="note warn">ไม่พบข้อมูลในไฟล์</div>';
          $('#ok', el).disabled = !ok;
        };
        $('#pf', el).onchange = (e) => e.target.files[0] && window.SC.fileText(e.target.files[0]).then(preview, () => {});
        $('#pp', el).oninput = (e) => preview(e.target.value);
        $('#fetch', el).onclick = async () => { if (/drive\.google\.com\/drive\/(u\/\d+\/)?folders\//.test($('#gl', el).value)) { $('#pv', el).hidden = false; $('#pv', el).innerHTML = `<div class="note"><b>ลิงก์นี้เป็นโฟลเดอร์ Google Drive</b> ระบบจะดึงลิงก์ของแต่ละไฟล์ไปใส่ในหน้าสื่อการสอนให้ (เปิดจาก Drive ได้เลย ไม่ต้องอัปโหลด) <button class="btn btn-primary btn-sm" id="toDrive">ดึงลิงก์ไฟล์จากโฟลเดอร์นี้</button><br><span class="small">ถ้าต้องการดึงหัวข้อจากเนื้อหาสไลด์ด้วย ให้ดาวน์โหลดโฟลเดอร์เป็น .zip แล้วเลือกในแท็บ <b>ไฟล์สไลด์การสอน</b></span></div>`; const fl = $('#gl', el).value.trim(); $('#toDrive', el).onclick = () => { el.querySelector('[data-close]')?.click(); window.SC.driveLinks(c, { folder: fl, fromPlan: true }, done); }; return; } const url = sheetCsvUrl($('#gl', el).value.trim()); if (!url) { toast('ลิงก์ต้องเป็น Google Sheets หรือ Google Drive', 'err'); return; }
          const b = $('#fetch', el); b.disabled = true; b.textContent = 'กำลังดึง…';
          try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); const t = await r.text(); if (/^\s*<(!doctype|html)/i.test(t)) throw new Error('html'); preview(t); toast('ดึงข้อมูลแล้ว'); }
          catch (e) { $('#pv', el).innerHTML = `<div class="note warn">ดึงข้อมูลจากลิงก์นี้ไม่ได้ ไฟล์อาจยังไม่ได้แชร์แบบสาธารณะ ลองใช้ ไฟล์ › แชร์ › เผยแพร่ไปยังเว็บ แล้วเลือก CSV หรือดาวน์โหลดเป็น CSV แล้วใช้แท็บ “ไฟล์ Excel / CSV”</div>`; }
          b.disabled = false; b.textContent = 'ดึงข้อมูล'; };
        $('#ok', el).onclick = () => { const good = rows.filter(r => !r.why); const repl = $('#how', el).value === 'replace'; const pl = repl ? [] : D().plan[c.id];
          good.forEach(r => { const ex = pl.find(p => p.week === r.week); const v = { week: r.week, date: r.date, topic: r.topic, activity: r.activity, media: r.media }; if (ex) Object.assign(ex, Object.fromEntries(Object.entries(v).filter(([, x]) => x !== '' && x != null))); else pl.push({ id: uid('w'), status: r.date < today() ? 'สอนแล้ว' : 'วางแผน', ...v }); });
          pl.sort((a, b) => a.week - b.week); D().plan[c.id] = pl; save(); close(); toast(`นำเข้าแผนการสอน ${good.length} สัปดาห์แล้ว`); done(); };
        { const base = $('#ok', el).onclick; $('#ok', el).onclick = async () => { if (!$('[data-pane=slides]', el).hidden && srows.length && window.SC.fileStore) { try { await Promise.all(srows.filter(r => r.on && r.blob).map(r => window.SC.fileStore.put(c.id + '|' + r.file, r.blob))); } catch (e) { console.warn(e); toast('เก็บไฟล์สไลด์ในเครื่องไม่สำเร็จ ยังนำเข้าแผนได้ตามปกติ', 'err'); } } base(); }; }
      } });
  };

  /* ---------- เกม: SPU SANOOK ---------- */
  const OPT_COL = ['#E11D48', '#2563C9', '#D97706', '#16A34A']; const OPT_SH = ['▲', '◆', '●', '■'];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cr = (t) => () => `<a href="#/tools">กิจกรรมในชั้นเรียน</a> / <b>${t}</b>`;
  const SAMPLE = 'ข้อใดเป็นปัจจัยภายนอกใน SWOT | โอกาส | จุดแข็ง | จุดอ่อน | ทรัพยากรบุคคล\n4P ทางการตลาดไม่รวมข้อใด | People | Product | Price | Place\nตัวย่อ KPI มาจากคำใด | Key Performance Indicator | Key Process Index | Key Product Item | Key Plan Indicator\nหน้าที่แรกของการจัดการคือข้อใด | การวางแผน | การควบคุม | การชี้นำ | การจัดองค์การ\nB2C หมายถึงข้อใด | ธุรกิจขายให้ผู้บริโภค | ธุรกิจขายให้ธุรกิจ | ผู้บริโภคขายให้ธุรกิจ | รัฐขายให้ธุรกิจ';
  const TNAMES = ['ทีมฟ้า', 'ทีมทอง', 'ทีมเขียว', 'ทีมชมพู', 'ทีมม่วง', 'ทีมส้ม']; const TCOL = ['#0284C7', '#D97706', '#16A34A', '#DB2777', '#7C3AED', '#EA580C'];
  route('/tools/sanook', (v) => {
    const st = { teams: [], qs: [], i: 0, phase: 'setup', t: 0, tm: null, secs: 20, awarded: new Set() };
    const setup = () => {
      const banks = Object.entries(D().qbank || {}).filter(([, l]) => l.some(q => q.type === 'single' && q.options?.length >= 2));
      const P = st.prefs || (st.prefs = { src: 'custom', text: SAMPLE, n: 4, names: TNAMES.slice(), secs: 20, pts: 100, mix: true, mode: 'cards' });
      v.innerHTML = pageHead({ eyebrow: 'Game', title: 'SPU SANOOK', sub: 'เกมตอบคำถามแข่งเป็นทีม ฉายขึ้นจอแล้วให้แต่ละทีมยกป้ายสีคำตอบ', back: '/tools' }) + `<div class="wh-layout snk-layout">
        <section class="card wh-panel snk-q"><div class="wh-ph"><h3>${ic('bulb')}คำถาม</h3><span class="badge b-grey" id="qN">0 ข้อ</span></div>
          <div class="field"><label>แหล่งคำถาม</label><div class="snk-src"><button type="button" class="snk-chip" data-src="custom">${ic('edit')}พิมพ์เอง</button>${banks.map(([cid, l]) => `<button type="button" class="snk-chip" data-src="${cid}">${ic('book')}คลังข้อสอบ ${esc(course(cid)?.code || cid)}<small>${l.filter(q => q.type === 'single' && q.options?.length >= 2).length} ข้อ</small></button>`).join('')}</div></div>
          <div class="field" id="cw"><div class="snk-lh"><label for="cq">พิมพ์ 1 ข้อต่อบรรทัด: <b>คำถาม | คำตอบที่ถูก | ตัวเลือกผิด | …</b></label><span class="grow"></span><button type="button" class="btn btn-ghost btn-sm" id="smp">ใช้ตัวอย่าง</button></div><textarea class="input" id="cq" rows="7">${esc(P.text)}</textarea></div>
          <div class="snk-pv-h"><b>ตัวอย่างคำถาม</b><span class="small muted-text" id="pvS"></span></div><ol class="snk-pv" id="pv"></ol></section>
        <div class="wh-side"><section class="card wh-panel"><div class="wh-ph"><h3>${ic('users')}ทีม</h3><div class="gp-step snk-step"><button type="button" class="btn btn-ghost" id="tDn" aria-label="ลดทีม">−</button><b id="tnV">4</b><button type="button" class="btn btn-ghost" id="tUp" aria-label="เพิ่มทีม">+</button></div></div><div class="snk-teams" id="tnames"></div></section>
          <section class="card wh-panel"><div class="wh-ph"><h3>${ic('timer')}ตั้งค่าเกม</h3></div>
            <div class="field"><label>เวลาต่อข้อ</label><div class="seg snk-seg" id="secSeg">${[10, 20, 30, 60].map(s => `<button type="button" data-sec="${s}">${s} วิ</button>`).join('')}</div></div>
            <div class="field"><label>คะแนนเมื่อตอบถูก</label><div class="seg snk-seg" id="ptSeg">${[10, 50, 100].map(s => `<button type="button" data-pt="${s}">${s}</button>`).join('')}</div></div>
            <label class="sv-switch"><input type="checkbox" id="mix" ${P.mix ? 'checked' : ''}><i></i>สลับลำดับคำถาม</label></section>
          <section class="card wh-panel"><div class="wh-ph"><h3>${ic('qr')}วิธีตอบของนักศึกษา</h3></div>
            <div class="snk-modes"><button type="button" class="snk-mode" data-mode="cards"><b>ยกป้ายสี</b><small>ไม่ต้องใช้มือถือ อาจารย์กดให้คะแนนทีมที่ตอบถูก</small></button><button type="button" class="snk-mode" data-mode="mobile"><b>ตอบผ่านมือถือ (QR)</b><small>นักศึกษาสแกนเข้าห้อง เลือกทีม แล้วตอบบนมือถือ ระบบคิดคะแนนอัตโนมัติตามความถูกและความเร็ว</small></button></div>
            <div class="note warn mt-s" id="mobNote" hidden>โหมดตอบผ่านมือถือต้อง <a href="#/settings">เข้าสู่ระบบคลาวด์ที่หน้าตั้งค่า</a> ก่อน เพื่อให้มือถือของนักศึกษาส่งคำตอบมาถึงเครื่องนี้ได้</div></section>
          <section class="card wh-panel snk-go"><div class="snk-sum" id="sum"></div><div class="error-text" id="err"></div><button class="btn btn-primary btn-lg" id="start">${ic('trophy')}เริ่มเกม</button></section></div></div>`;
      const parse = () => { if (P.src !== 'custom') { const l = (D().qbank[P.src] || []).filter(q => q.type === 'single' && q.options?.length >= 2); return { ok: l.map(q => ({ q: q.q, answer: q.answer, options: q.options.slice(0, 4) })), bad: [] }; }
        const ok = [], bad = []; P.text.split(/\r?\n/).forEach((l, i) => { if (!l.trim()) return; const p = l.split('|').map(x => x.trim()); if (p.length >= 3 && p.every(Boolean)) ok.push({ q: p[0], answer: p[1], options: p.slice(1, 5) }); else bad.push(i + 1); }); return { ok, bad }; };
      const drawQ = () => { $$('[data-src]').forEach(b => b.classList.toggle('on', b.dataset.src === P.src)); $('#cw').hidden = P.src !== 'custom'; const { ok, bad } = parse();
        $('#qN').textContent = ok.length + ' ข้อ'; $('#pvS').textContent = bad.length ? `บรรทัดที่ ${bad.join(', ')} รูปแบบไม่ถูกต้อง จะไม่ถูกนำไปใช้` : '';
        $('#pvS').classList.toggle('error-text', !!bad.length);
        $('#pv').innerHTML = ok.slice(0, 30).map(q => `<li><span class="t">${esc(q.q)}</span><span class="snk-ans">${OPT_SH[0]} ${esc(q.answer)}</span><span class="small muted-text">${q.options.length} ตัวเลือก</span></li>`).join('') + (ok.length > 30 ? `<li class="small muted-text">… และอีก ${ok.length - 30} ข้อ</li>` : '') || '<li class="wh-empty">ยังไม่มีคำถามที่ใช้ได้</li>'; drawSum(); };
      const drawT = () => { $('#tnV').textContent = P.n; $('#tDn').disabled = P.n <= 2; $('#tUp').disabled = P.n >= 6;
        $('#tnames').innerHTML = Array.from({ length: P.n }, (_, i) => `<label class="snk-team" style="--c:${TCOL[i]}"><span class="dot"></span><input class="input" data-tn="${i}" value="${esc(P.names[i] || TNAMES[i])}" aria-label="ชื่อทีม ${i + 1}" maxlength="24"></label>`).join('');
        $$('[data-tn]').forEach(x => x.oninput = () => { P.names[x.dataset.tn] = x.value; }); drawSum(); };
      const drawSum = () => { const n = parse().ok.length; $('#sum').innerHTML = `<div><b>${n}</b><span>คำถาม</span></div><div><b>${P.n}</b><span>ทีม</span></div><div><b>~${Math.max(1, Math.round(n * (P.secs + 15) / 60))}</b><span>นาที</span></div>`; $('#start').disabled = !n; };
      const segs = () => { $$('[data-sec]').forEach(b => b.classList.toggle('on', +b.dataset.sec === P.secs)); $$('[data-pt]').forEach(b => b.classList.toggle('on', +b.dataset.pt === P.pts)); drawSum(); };
      $$('[data-src]').forEach(b => b.onclick = () => { P.src = b.dataset.src; drawQ(); });
      $('#cq').oninput = (e) => { P.text = e.target.value; drawQ(); };
      $('#smp').onclick = () => { P.text = SAMPLE; $('#cq').value = SAMPLE; drawQ(); };
      $('#tUp').onclick = () => { P.n = Math.min(6, P.n + 1); drawT(); }; $('#tDn').onclick = () => { P.n = Math.max(2, P.n - 1); drawT(); };
      $$('[data-sec]').forEach(b => b.onclick = () => { P.secs = +b.dataset.sec; segs(); }); $$('[data-pt]').forEach(b => b.onclick = () => { P.pts = +b.dataset.pt; segs(); });
      $('#mix').onchange = (e) => { P.mix = e.target.checked; };
      const live = () => !!(window.SC.cloud && window.SC.cloud.liveReady && window.SC.cloud.liveReady()) || !!window.SC._liveTest;
      const modes = () => { $$('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === P.mode)); $('#mobNote').hidden = !(P.mode === 'mobile' && !live()); drawSum(); if (P.mode === 'mobile' && !live()) $('#start').disabled = true; };
      $$('[data-mode]').forEach(b => b.onclick = () => { P.mode = b.dataset.mode; modes(); }); modes();
      drawQ(); drawT(); segs();
      $('#start').onclick = () => { const qs = parse().ok;
        if (!qs.length) { $('#err').textContent = 'ไม่พบคำถามที่ใช้ได้ (ต้องมีคำถาม คำตอบที่ถูก และตัวเลือกผิดอย่างน้อย 1 ตัว)'; return; }
        st.qs = (P.mix ? shuffle(qs) : qs).map(q => ({ ...q, options: shuffle(q.options) })); st.teams = Array.from({ length: P.n }, (_, i) => ({ name: (P.names[i] || '').trim() || TNAMES[i], score: 0, c: TCOL[i] })); st.secs = P.secs; st.pts = P.pts; st.i = 0; st.mobile = P.mode === 'mobile'; if (st.mobile) lobby(); else ask(); };
    };
    const stage = (inner) => { v.innerHTML = `<div class="game-stage" id="gs"><div class="gs-top"><b>SPU SANOOK</b><span class="grow"></span><span class="gs-prog"><i style="width:${Math.min(st.i + 1, st.qs.length) / st.qs.length * 100}%"></i></span><span class="small">ข้อ ${Math.min(st.i + 1, st.qs.length)}/${st.qs.length}</span><button class="btn btn-ghost btn-sm" id="fs">${ic('screen')}เต็มจอ</button><button class="btn btn-ghost btn-sm" id="quit">ออก</button></div>${inner}<div class="gs-teams">${st.teams.map((t, k) => `<button class="gs-team ${st.awarded.has(k) ? 'on' : ''}" style="--c:${t.c || '#2563C9'}" data-tm="${k}" ${st.phase !== 'reveal' || st.mobile ? 'disabled' : ''}><span>${esc(t.name)}${st.g ? ` <small>${pCount(k)} คน</small>` : ''}</span><b>${Math.round(t.score)}</b></button>`).join('')}</div></div>`;
      $('#fs').onclick = () => document.fullscreenElement ? document.exitFullscreen?.() : $('#gs').requestFullscreen?.(); $('#quit').onclick = () => { clearInterval(st.tm); endLive(); setup(); }; };
    const ask = () => { st.phase = 'ask'; st.awarded = new Set(); st.t = st.secs; const q = st.qs[st.i]; if (st.g) { st.g.times[st.i] = { at: new Date().toISOString() }; setLive('ask', st.i); }
      const draw = () => { stage(`<div class="gs-q">${esc(q.q)}</div><div class="gs-timer"><div class="gs-ring" style="--p:${st.t / st.secs * 100}">${st.t}</div></div><div class="gs-opts">${q.options.map((o, k) => `<div class="gs-opt ${st.phase === 'reveal' ? (o === q.answer ? 'right' : 'wrong') : ''}" style="--c:${OPT_COL[k]}"><span class="sh">${OPT_SH[k]}</span>${esc(o)}${st.g && st.phase === 'reveal' ? `<span class="gs-cnt">${optCount(k)} คน</span>` : ''}</div>`).join('')}</div><div class="gs-ctrl">${st.g ? liveBar(q) : ''}${st.phase === 'ask' ? `<button class="btn btn-primary btn-lg" id="rev">เฉลยคำตอบ</button>` : st.phase === 'closing' ? `<span class="small">กำลังรวบรวมคำตอบจากมือถือ…</span>` : `<span class="small">${st.g ? 'ระบบให้คะแนนจากคำตอบบนมือถือแล้ว' : `คลิกชื่อทีมที่ตอบถูกเพื่อให้ ${st.pts || 100} คะแนน`}</span><button class="btn btn-primary btn-lg" id="next">${st.i + 1 < st.qs.length ? 'ข้อถัดไป' : 'ดูผลรวม'} ${ic('arrowRight')}</button>`}</div>`);
        if ($('#rev')) $('#rev').onclick = reveal; if ($('#next')) $('#next').onclick = () => { st.i++; st.i < st.qs.length ? ask() : podium(); };
        $$('[data-tm]').forEach(b => b.onclick = () => { const k = +b.dataset.tm; if (st.awarded.has(k)) { st.awarded.delete(k); st.teams[k].score -= st.pts || 100; } else { st.awarded.add(k); st.teams[k].score += st.pts || 100; } draw(); }); };
      const reveal = async () => { clearInterval(st.tm); if (!st.g) { st.phase = 'reveal'; draw(); return; }
        if (st.phase !== 'ask') return; st.phase = 'closing'; st.g.times[st.i].close = Date.now(); setLive('closing', st.i); draw();
        await pull(); await new Promise(r => setTimeout(r, 1800)); await pull(); if (!document.body.contains($('#gs'))) return;
        finalize(st.i); st.phase = 'reveal'; setLive('reveal', st.i); draw(); };
      st.redraw = () => { if (st.phase === 'ask' || st.phase === 'closing') { const el = $('#ansN'); if (el) el.textContent = ansCount(); if (st.g && st.phase === 'ask' && ansCount() >= Object.keys(st.g.players).length && ansCount() > 0) reveal(); } };
      clearInterval(st.tm); st.tm = setInterval(() => { if (!document.body.contains($('#gs'))) return clearInterval(st.tm); st.t--; if (st.t <= 0) reveal(); else { const r = $('.gs-ring'); if (r) { r.textContent = st.t; r.style.setProperty('--p', st.t / st.secs * 100); r.classList.toggle('hot', st.t <= 5); } } }, 1000);
      draw(); };
    const podium = () => { st.phase = 'end'; if (st.g) setLive('end', st.i - 1); const rk = st.teams.map((t, k) => ({ ...t, k, score: Math.round(t.score) })).sort((a, b) => b.score - a.score);
      stage(`<div class="gs-q">สรุปผลการแข่งขัน</div><div class="podium">${rk.map((t, i) => `<div class="pd ${i === 0 ? 'win' : ''}" style="--c:${t.c || '#2563C9'}"><div class="medal">${i + 1}</div><div class="nm">${esc(t.name)}</div><div class="sc">${t.score}</div></div>`).join('')}</div>${st.g ? topBoard(10) : ''}<div class="gs-ctrl"><button class="btn btn-ghost btn-lg" id="pdC">${ic('copy')}คัดลอกผล</button><button class="btn btn-ghost btn-lg" id="pdX">${ic('download')}ส่งออก</button><button class="btn btn-primary btn-lg" id="again">เล่นอีกรอบ</button></div>`);
      $('#again').onclick = () => { endLive(); setup(); };
      $('#pdC').onclick = () => { navigator.clipboard?.writeText('ผลการแข่งขัน SPU SANOOK\n' + rk.map((t, i) => `${i + 1}. ${t.name} ${t.score} คะแนน`).join('\n')); toast('คัดลอกผลแล้ว'); };
      $('#pdX').onclick = () => exportRows(`ผล-SPU-SANOOK-${new Date().toISOString().slice(0, 10)}`, [['อันดับ', 'ทีม', 'คะแนน'], ...rk.map((t, i) => [i + 1, t.name, t.score]), ...(st.g ? [[], ['อันดับ', 'ผู้เล่น', 'ทีม', 'คะแนน'], ...players().map((x, i) => [i + 1, x.name, (st.teams[x.team] || {}).name || '', Math.round(x.score)])] : [])]); };
    /* ---------- โหมดตอบผ่านมือถือ ---------- */
    const players = () => Object.values((st.g && st.g.players) || {}).sort((a, b) => (b.score || 0) - (a.score || 0));
    const pCount = (k) => Object.values((st.g && st.g.players) || {}).filter(p => p.team === k).length;
    const ansCount = () => Object.keys(((st.g && st.g.ans) || {})[st.i] || {}).length;
    const optCount = (k) => Object.values(((st.g && st.g.ans) || {})[st.i] || {}).filter(a => a.a === k).length;
    const pull = async () => { try { if (window.SC.cloud && window.SC.cloud.liveReady()) await window.SC.cloud.pullInbox(); } catch (e) { } };
    const setLive = (phase, i) => { const g = st.g; if (!g) return; g.state = { i, phase, at: new Date().toISOString(), seq: ((g.state || {}).seq || 0) + 1 }; save(); try { window.SC.cloud && window.SC.cloud.push && window.SC.cloud.push(); } catch (e) { } };
    const finalize = (i) => { const g = st.g; g.fin[i] = true; const A = g.ans[i] || {};
      g.teams.forEach((tm, k) => { const mem = Object.entries(g.players).filter(([, p]) => p.team === k); const add = mem.length ? mem.reduce((s, [p]) => s + ((A[p] || {}).pts || 0), 0) / mem.length : 0; tm.score = (tm.score || 0) + add; st.teams[k].score = tm.score; }); save(); };
    const endLive = () => { clearInterval(st.poll); if (st.g) { st.g.open = false; save(); try { window.SC.cloud.push(); } catch (e) { } } st.g = null; };
    const joinURL = () => window.SC.baseURL() + (window.SC.wsHash ? window.SC.wsHash('#/g/' + st.g.id) : '#/g/' + st.g.id);
    const liveBar = () => `<span class="gs-live"><span class="gs-mqr">${window.SC.qrSVG(joinURL(), 84, { logo: false })}</span><span>ตอบแล้ว <b id="ansN">${ansCount()}</b>/${Object.keys(st.g.players).length} คน</span></span>`;
    const topBoard = (n) => { const ps = players().slice(0, n); return ps.length ? `<div class="gs-board"><b>อันดับผู้เล่น</b>${ps.map((p, i) => `<div><span class="r">${i + 1}</span><span class="nm">${esc(p.name)}</span><span class="tm" style="--c:${(st.teams[p.team] || {}).c || '#888'}">${esc((st.teams[p.team] || {}).name || '')}</span><b>${Math.round(p.score || 0)}</b></div>`).join('')}</div>` : ''; };
    const lobby = () => {
      (D().games || []).forEach(x => { x.open = false; }); D().games = (D().games || []).slice(0, 4);
      st.g = { id: uid('g'), title: 'SPU SANOOK', open: true, secs: st.secs, pts: st.pts, teams: st.teams.map(x => ({ name: x.name, c: x.c, score: 0 })), qs: st.qs.map(q => ({ q: q.q, options: q.options, answer: q.answer })), state: { i: -1, phase: 'lobby', at: new Date().toISOString(), seq: 1 }, players: {}, ans: {}, times: {}, fin: {}, createdAt: new Date().toISOString() };
      D().games.unshift(st.g); st.phase = 'lobby'; save(); try { window.SC.cloud.push(); } catch (e) { }
      const url = joinURL();
      const drawL = () => { if (!document.body.contains($('#gs')) && st.phase !== 'lobby') return; const n = Object.keys(st.g.players).length;
        stage(`<div class="gs-lobby"><div class="gs-lqr"><div class="gs-qrbox">${window.SC.qrSVG(url, 360)}</div><p>สแกนด้วยกล้องโทรศัพท์ เพื่อเข้าร่วมเกม</p><div class="gs-link"><span class="mono">${esc(url.replace(/^https?:\/\//, '').slice(0, 64))}${url.length > 72 ? '…' : ''}</span><button class="btn btn-ghost btn-sm" id="cpL">${ic('copy')}คัดลอกลิงก์</button></div></div>
          <div class="gs-lside"><div class="gs-lcount"><b>${n}</b> คนเข้าร่วมแล้ว</div><div class="gs-lteams">${st.teams.map((t, k) => { const ps = Object.values(st.g.players).filter(p => p.team === k); return `<div class="gs-lteam" style="--c:${t.c}"><div class="h"><b>${esc(t.name)}</b><span>${ps.length} คน</span></div><div class="ns">${ps.map(p => `<span>${esc(p.name)}</span>`).join('') || '<small>ยังไม่มีสมาชิก</small>'}</div></div>`; }).join('')}</div>
          <button class="btn btn-lg gs-go" id="goQ" ${n ? '' : 'disabled'}>${ic('trophy')}เริ่มคำถามแรก</button><p class="small" style="opacity:.75;margin:0">${n ? 'นักศึกษาเข้าร่วมระหว่างเกมได้ คะแนนทีมคิดจากค่าเฉลี่ยของสมาชิก' : 'รอนักศึกษาสแกน QR…'}</p></div></div>`);
        $('#cpL').onclick = () => { navigator.clipboard?.writeText(url); toast('คัดลอกลิงก์แล้ว'); };
        $('#goQ').onclick = () => { st.i = 0; ask(); }; };
      st.redraw = () => { if (st.phase === 'lobby') drawL(); };
      clearInterval(st.poll); st.poll = setInterval(async () => { if (!document.body.contains($('#gs'))) { clearInterval(st.poll); return; } await pull(); st.redraw && st.redraw(); }, 2000);
      drawL(); };
    setup();
  }, { nav: '/tools', crumbs: cr('SPU SANOOK') });

  /* ---------- หน้าของนักศึกษา: เข้าร่วมเกมผ่าน QR ---------- */
  route('/g/:id', (root, { id }) => {
    const KEYM = 'spu-sc-g-' + id; let me = {}; try { me = JSON.parse(localStorage.getItem(KEYM)) || {}; } catch (e) { } me.ans = me.ans || {}; me.seen = me.seen || {};
    const keepMe = () => localStorage.setItem(KEYM, JSON.stringify(me));
    if (!me.p) { me.p = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); keepMe(); }
    root.innerHTML = `<div class="gq-pub" id="gpp"><div class="gq-top"><span class="brand-mark">SPU</span><b>SPU SANOOK</b><span class="grow"></span><span id="gpMe"></span></div><div class="gq-main" id="gpm"><div class="gq-wait"><div class="spin"></div><p>กำลังเชื่อมต่อเกม…</p></div></div></div>`;
    let G = null, key = '', tick = null, busy = false;
    const send = (v) => window.SC.cloud ? window.SC.cloud.sendGame(id, v) : Promise.resolve(false);
    const meBar = () => { const tm = G && me.joined ? G.teams[me.team] : null; $('#gpMe').innerHTML = tm ? `<span class="gq-chip" style="--c:${tm.c}">${esc(me.name)} · ${esc(tm.name)}</span>` : ''; };
    const view = (h) => { $('#gpm').innerHTML = h; meBar(); };
    const joinView = () => { view(`<div class="gq-card"><h2>เข้าร่วมเกม</h2><p class="muted-text">${esc(G.title || 'SPU SANOOK')} · ${G.n} ข้อ</p><div class="field"><label for="nick">ชื่อเล่นที่จะแสดงบนจอ</label><input class="input" id="nick" maxlength="20" value="${esc(me.name || '')}" autocomplete="nickname"></div>
      <label>เลือกทีม</label><div class="gq-teams">${G.teams.map((t, k) => `<button type="button" class="gq-team ${me.team === k ? 'on' : ''}" data-t="${k}" style="--c:${t.c}"><b>${esc(t.name)}</b><small>${t.n || 0} คน</small></button>`).join('')}</div><div class="error-text" id="je"></div><button class="btn btn-primary btn-lg gq-btn" id="join">เข้าร่วม</button></div>`);
      $$('[data-t]').forEach(b => b.onclick = () => { me.team = +b.dataset.t; $$('[data-t]').forEach(x => x.classList.toggle('on', x === b)); });
      $('#join').onclick = async () => { const nm = $('#nick').value.trim(); if (!nm) { $('#je').textContent = 'กรุณาใส่ชื่อเล่น'; return; } if (!Number.isInteger(me.team)) { $('#je').textContent = 'กรุณาเลือกทีม'; return; }
        $('#join').disabled = true; const ok = await send({ p: me.p, join: true, name: nm, team: me.team }); if (!ok) { $('#je').textContent = 'ส่งไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง'; $('#join').disabled = false; return; }
        me.name = nm; me.joined = true; keepMe(); key = ''; render(); }; };
    const render = () => { if (!document.body.contains($('#gpp'))) return;
      if (!G) { view(`<div class="gq-card gq-center">${ic('lock')}<h2>ไม่พบเกม</h2><p class="muted-text">เกมนี้จบแล้ว หรือ QR ไม่ถูกต้อง</p></div>`); return; }
      const s = G.state, mine = G.players[me.p]; const k = [s.phase, s.i, s.seq, me.joined, me.ans[s.i], mine ? mine.s : ''].join('|'); if (k === key) return; key = k;
      if (!me.joined) return joinView();
      if (s.phase === 'lobby') return view(`<div class="gq-card gq-center"><div class="gq-ok">${ic('check')}</div><h2>เข้าร่วมแล้ว</h2><p class="muted-text">รออาจารย์เริ่มเกม ดูคำถามบนจอหน้าห้อง</p><button class="btn btn-ghost mt" id="chg">เปลี่ยนชื่อหรือทีม</button></div>`), $('#chg').onclick = () => { me.joined = false; keepMe(); key = ''; joinView(); };
      if (s.phase === 'ask' && G.q) { if (!me.seen[s.i]) { me.seen[s.i] = Date.now(); keepMe(); }
        if (me.ans[s.i] != null) return view(`<div class="gq-card gq-center"><div class="gq-sent" style="--c:${OPT_COL[me.ans[s.i]]}">${OPT_SH[me.ans[s.i]]}</div><h2>ส่งคำตอบแล้ว</h2><p class="muted-text">รอเฉลยบนจอหน้าห้อง</p></div>`);
        view(`<div class="gq-q"><div class="gq-qh"><span>ข้อ ${s.i + 1}/${G.n}</span><span class="gq-tm" id="gpT"></span></div><h2>${esc(G.q.q)}</h2></div><div class="gq-opts">${G.q.options.map((o, k) => `<button class="gq-opt" data-a="${k}" style="--c:${OPT_COL[k]}"><span class="sh">${OPT_SH[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>`);
        const left = () => Math.max(0, Math.ceil((G.secs || 20) - (Date.now() - me.seen[s.i]) / 1000)); const upd = () => { const el = $('#gpT'); if (el) el.textContent = left() + ' วิ'; }; upd(); clearInterval(tick); tick = setInterval(upd, 500);
        $$('[data-a]').forEach(b => b.onclick = async () => { if (busy) return; busy = true; const a = +b.dataset.a; me.ans[s.i] = a; keepMe(); b.classList.add('on'); const ok = await send({ p: me.p, i: s.i, a }); busy = false; if (!ok) { delete me.ans[s.i]; keepMe(); b.classList.remove('on'); alertBox('ส่งคำตอบไม่สำเร็จ ลองกดอีกครั้ง'); return; } key = ''; render(); });
        return; }
      clearInterval(tick);
      if (s.phase === 'ask' || s.phase === 'closing') return view(`<div class="gq-card gq-center"><div class="spin"></div><h2>หมดเวลา</h2><p class="muted-text">กำลังรวบรวมคำตอบ รอเฉลย…</p></div>`);
      if (s.phase === 'reveal' && G.q) { const my = me.ans[s.i]; const ok = my != null && my === G.q.ans; const pts = mine && mine.last != null ? mine.last : 0;
        return view(`<div class="gq-card gq-center gq-res ${my == null ? 'skip' : ok ? 'ok' : 'bad'}"><div class="gq-big">${my == null ? '–' : ok ? ic('check') : '✕'}</div><h2>${my == null ? 'ไม่ได้ตอบข้อนี้' : ok ? 'ถูกต้อง!' : 'ยังไม่ถูก'}</h2>${ok ? `<p class="gq-pts">+${pts} คะแนน</p>` : `<p class="muted-text">คำตอบที่ถูก: <b>${esc(G.q.options[G.q.ans])}</b></p>`}<div class="gq-stat"><div><b>${mine ? mine.s : 0}</b><span>คะแนนรวม</span></div><div><b>${mine ? mine.r : '–'}</b><span>อันดับ</span></div></div><p class="muted-text small">รอข้อต่อไปบนจอหน้าห้อง</p></div>`); }
      if (s.phase === 'end') { const tr = G.teams.map((t, k) => ({ ...t, k })).sort((a, b) => b.score - a.score);
        return view(`<div class="gq-card gq-center"><div class="gq-ok gold">${ic('trophy')}</div><h2>จบเกมแล้ว</h2><div class="gq-stat"><div><b>${mine ? mine.s : 0}</b><span>คะแนนของคุณ</span></div><div><b>${mine ? mine.r : '–'}</b><span>อันดับ</span></div></div><div class="gq-tr">${tr.map((t, i) => `<div style="--c:${t.c}"><span>${i + 1}</span><b>${esc(t.name)}</b><em>${t.score}</em></div>`).join('')}</div></div>`); }
    };
    const alertBox = (m) => { const e = document.createElement('div'); e.className = 'gq-toast'; e.textContent = m; document.body.appendChild(e); setTimeout(() => e.remove(), 2500); };
    const loop = async () => { if (!document.body.contains($('#gpp'))) return; try { G = await (window.SC.cloud ? window.SC.cloud.fetchGame(id) : null); } catch (e) { } render(); setTimeout(loop, G && G.state.phase === 'end' ? 8000 : 2000); };
    loop();
  }, { public: true });

  /* ---------- เกม: ทายธงชาติ (วาดธงด้วย SVG จึงแสดงได้ทุกเครื่อง) ---------- */
  const H = (...c) => ({ h: c }), V = (...c) => ({ v: c });
  const FLAGS = [
    ['ไทย', { h: ['#A51931', '#F4F5F8', '#2D2A4A', '#2D2A4A', '#F4F5F8', '#A51931'] }], ['ญี่ปุ่น', { bg: '#fff', disc: ['#BC002D', .3] }], ['บังกลาเทศ', { bg: '#006A4E', disc: ['#F42A41', .3, .45] }],
    ['ลาว', { h: ['#CE1126', '#002868', '#002868', '#CE1126'], disc: ['#fff', .2] }], ['อินโดนีเซีย', H('#CE1126', '#fff')], ['โปแลนด์', H('#fff', '#DC143C')],
    ['เยอรมนี', H('#000', '#DD0000', '#FFCE00')], ['รัสเซีย', H('#fff', '#0039A6', '#D52B1E')], ['เนเธอร์แลนด์', H('#AE1C28', '#fff', '#21468B')], ['ฮังการี', H('#CD2A3E', '#fff', '#436F4D')], ['บัลแกเรีย', H('#fff', '#00966E', '#D62612')],
    ['เอสโตเนีย', H('#0072CE', '#000', '#fff')], ['ลิทัวเนีย', H('#FDB913', '#006A44', '#C1272D')], ['ออสเตรีย', H('#ED2939', '#fff', '#ED2939')], ['ยูเครน', H('#0057B7', '#FFD700')], ['เยเมน', H('#CE1126', '#fff', '#000')],
    ['ฝรั่งเศส', V('#0055A4', '#fff', '#EF4135')], ['อิตาลี', V('#009246', '#fff', '#CE2B37')], ['ไอร์แลนด์', V('#169B62', '#fff', '#FF883E')], ['เบลเยียม', V('#000', '#FDDA24', '#EF3340')], ['ไนจีเรีย', V('#008751', '#fff', '#008751')],
    ['เปรู', V('#D91023', '#fff', '#D91023')], ['โรมาเนีย', V('#002B7F', '#FCD116', '#CE1126')], ['มาลี', V('#14B53A', '#FCD116', '#CE1126')], ['กินี', V('#CE1126', '#FCD116', '#009460')], ['ไอวอรีโคสต์', V('#F77F00', '#fff', '#009E60')],
    ['สวีเดน', { bg: '#006AA7', cross: '#FECC02' }], ['เดนมาร์ก', { bg: '#C8102E', cross: '#fff' }], ['ฟินแลนด์', { bg: '#fff', cross: '#002F6C' }], ['นอร์เวย์', { bg: '#BA0C2F', cross: '#fff', inner: '#00205B' }],
    ['สวิตเซอร์แลนด์', { bg: '#DA291C', plus: '#fff' }], ['เวียดนาม', { bg: '#DA251D', star: ['#FFFF00', .5, .5, .3] }], ['เมียนมา', { h: ['#FECB00', '#34B233', '#EA2839'], star: ['#fff', .5, .55, .33] }], ['โคลอมเบีย', { h: ['#FCD116', '#FCD116', '#003893', '#CE1126'] }],
    ['เซียร์ราลีโอน', H('#1EB53A', '#fff', '#0072C6')], ['กาบอง', H('#009E60', '#FCD116', '#3A75C4')], ['ปาเลา', { bg: '#4AADD6', disc: ['#FFDE00', .3, .45] }], ['โซมาเลีย', { bg: '#4189DD', star: ['#fff', .5, .5, .28] }], ['ซีเรีย', { h: ['#CE1126', '#fff', '#000'] }],
  ];
  function flagSVG(spec, w = 300) {
    const h = w * 2 / 3; let s = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ธง"><rect width="${w}" height="${h}" fill="${spec.bg || '#fff'}"/>`;
    if (spec.h) spec.h.forEach((c, i, a) => s += `<rect y="${i * h / a.length}" width="${w}" height="${h / a.length + .5}" fill="${c}"/>`);
    if (spec.v) spec.v.forEach((c, i, a) => s += `<rect x="${i * w / a.length}" width="${w / a.length + .5}" height="${h}" fill="${c}"/>`);
    if (spec.cross) { const t = h * .2, x = w * .3; s += `<rect x="${x}" width="${t}" height="${h}" fill="${spec.cross}"/><rect y="${(h - t) / 2}" width="${w}" height="${t}" fill="${spec.cross}"/>`; if (spec.inner) { const t2 = t / 2; s += `<rect x="${x + t2 / 2}" width="${t2}" height="${h}" fill="${spec.inner}"/><rect y="${(h - t2) / 2}" width="${w}" height="${t2}" fill="${spec.inner}"/>`; } }
    if (spec.plus) { const a = h * .6, t = a / 3.2; s += `<rect x="${(w - t) / 2}" y="${(h - a) / 2}" width="${t}" height="${a}" fill="${spec.plus}"/><rect x="${(w - a) / 2}" y="${(h - t) / 2}" width="${a}" height="${t}" fill="${spec.plus}"/>`; }
    if (spec.disc) { const [c, r, cx = .5] = spec.disc; s += `<circle cx="${w * cx}" cy="${h / 2}" r="${h * r}" fill="${c}"/>`; }
    if (spec.star) { const [c, cx, cy, r] = spec.star; const R = h * r; const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? R * .382 : R; return `${(w * cx + rr * Math.cos(a)).toFixed(1)},${(h * cy + rr * Math.sin(a)).toFixed(1)}`; }); s += `<polygon points="${pts.join(' ')}" fill="${c}"/>`; }
    return s + `<rect width="${w}" height="${h}" fill="none" stroke="rgba(0,0,0,.15)" stroke-width="2"/></svg>`;
  }
  window.SC.flagSVG = flagSVG;
  function quizGame(v, { title, sub, rounds = 10, make, render: renderQ, onRender, slug, pub }) {
    let i = 0, score = 0, streak = 0, best = 0, right = 0, set = [], lock = false, tm, miss = [], n = rounds;
    const head = () => pub ? `<div class="qg-pubh"><span class="brand-mark">SPU</span><b>${esc(title)}</b><span class="grow"></span><button class="btn btn-ghost btn-sm" id="fs">${ic('screen')}เต็มจอ</button></div>`
      : pageHead({ title, sub, back: '/tools', actions: `${slug ? `<button class="btn btn-ghost" id="qrP">${ic('qr')}ให้นักศึกษาเล่นบนมือถือ</button>` : ''}<button class="btn btn-ghost" id="fs">${ic('screen')}เต็มจอ</button>` });
    const fsOn = () => { const q = $('#qrP'); if (q) q.onclick = () => window.SC.qrModal(title, 'ฝึกเล่นเองบนมือถือ', '#/play/' + slug); $('#fs').onclick = () => document.fullscreenElement ? document.exitFullscreen?.() : $('#gb').requestFullscreen?.(); };
    const start = () => { set = make(n); i = 0; score = 0; streak = 0; best = 0; right = 0; miss = []; next(); };
    const next = () => { lock = false; const q = set[i];
      v.innerHTML = head() + `<section class="game-stage qg-stage" id="gb"><div class="gs-top"><b>${esc(title)}</b><span class="gs-prog"><i style="width:${(i + 1) / set.length * 100}%"></i></span><span class="qg-pill">ข้อ <b>${i + 1}</b>/${set.length}</span><span class="qg-pill">คะแนน <b>${score}</b></span><span class="qg-pill ${streak >= 3 ? 'hot' : ''}">ถูกติดกัน <b>${streak}</b></span></div>
        <div class="qg-body">${renderQ(q)}</div><div class="gs-opts qg-opts">${q.opts.map((o, k) => `<button class="gs-opt qg-opt" data-o="${k}" style="--c:${OPT_COL[k]}"><span class="sh">${OPT_SH[k]}</span>${esc(o)}<kbd>${k + 1}</kbd></button>`).join('')}</div><div class="game-msg qg-msg" id="gm" role="status">เลือกคำตอบ หรือกดปุ่มตัวเลข 1–4</div></section>`;
      fsOn(); onRender?.();
      const pick = (b) => { if (lock) return; lock = true; const ok = q.opts[+b.dataset.o] === q.answer;
        $$('[data-o]').forEach(x => { if (q.opts[+x.dataset.o] === q.answer) x.classList.add('right'); else x.classList.add(x === b ? 'wrong' : 'dim'); x.disabled = true; });
        if (ok) { streak++; right++; best = Math.max(best, streak); score += 10 + (streak >= 3 ? 5 : 0); } else { streak = 0; miss.push({ q, pick: q.opts[+b.dataset.o] }); }
        $('#gm').className = 'game-msg qg-msg ' + (ok ? 'ok' : 'bad');
        $('#gm').innerHTML = ok ? `<b>ถูกต้อง!</b>${streak >= 3 ? ` โบนัสถูกติดกัน ${streak} ข้อ +5` : ' +10 คะแนน'}` : `<b>ยังไม่ถูก</b> คำตอบคือ <b>${esc(q.answer)}</b>${q.extra ? ' · ' + esc(q.extra) : ''}`;
        tm = setTimeout(() => { if (!document.body.contains($('#gb'))) return; i++; i < set.length ? next() : end(); }, ok ? 1100 : 2200); };
      $$('[data-o]').forEach(b => b.onclick = () => pick(b));
      const key = (e) => { if (!document.body.contains($('#gb')) || lock) return document.removeEventListener('keydown', key); const k = +e.key; if (k >= 1 && k <= q.opts.length) { document.removeEventListener('keydown', key); pick($(`[data-o="${k - 1}"]`)); } };
      document.addEventListener('keydown', key);
    };
    const end = () => { const acc = Math.round(right / set.length * 100);
      v.innerHTML = head() + `<section class="game-stage qg-stage qg-end" id="gb"><div class="gs-top"><b>${esc(title)}</b></div>
        <div class="qg-res"><div class="qg-trophy">${ic('trophy')}</div><h2>ได้ ${score} คะแนน</h2><p>${acc >= 80 ? 'ยอดเยี่ยมมาก!' : acc >= 50 ? 'ทำได้ดี ลองอีกครั้งเพื่อทำคะแนนให้สูงขึ้น' : 'ลองอีกครั้ง แล้วจะเก่งขึ้นแน่นอน'}</p>
          <div class="snk-sum qg-sum"><div><b>${right}/${set.length}</b><span>ตอบถูก</span></div><div><b>${acc}%</b><span>ความแม่นยำ</span></div><div><b>${best}</b><span>ถูกติดกันสูงสุด</span></div></div>
          ${miss.length ? `<div class="qg-miss"><b>ข้อที่ตอบผิด</b>${miss.map(m => `<div><span>${esc(m.q.answer)}${m.q.extra ? ' · ' + esc(m.q.extra) : ''}</span><small>ตอบว่า ${esc(m.pick)}</small></div>`).join('')}</div>` : ''}
          <div class="qg-again"><span>จำนวนข้อรอบถัดไป</span><div class="seg">${[5, 10, 20].map(x => `<button type="button" data-n="${x}" class="${x === n ? 'on' : ''}">${x} ข้อ</button>`).join('')}</div><button class="btn btn-lg" id="again">เล่นอีกครั้ง</button></div></div></section>`;
      fsOn(); $$('[data-n]').forEach(b => b.onclick = () => { n = +b.dataset.n; $$('[data-n]').forEach(x => x.classList.toggle('on', x === b)); }); $('#again').onclick = start; };
    clearTimeout(tm); start();
  }
  const flagsCfg = (pub) => ({ slug: 'flags', pub, title: 'ทายธงชาติ', sub: 'ดูธงแล้วเลือกชื่อประเทศ ตอบถูกได้ 10 คะแนน ถูกติดกัน 3 ข้อขึ้นไปได้โบนัส',
    make: (n) => shuffle(FLAGS).slice(0, n).map(([name, spec]) => ({ spec, answer: name, opts: shuffle([name, ...shuffle(FLAGS.filter(f => f[0] !== name)).slice(0, 3).map(f => f[0])]) })),
    render: (q) => `<div class="flag-box">${flagSVG(q.spec, 360)}</div><p class="muted-text mb" style="text-align:center">ธงนี้เป็นของประเทศใด</p>` });
  route('/tools/flags', (v) => quizGame(v, flagsCfg(false)), { nav: '/tools', crumbs: cr('ทายธงชาติ') });

  /* ---------- เกม: ภาษา (เรียงอักษรเป็นคำศัพท์) ---------- */
  const WORDS = [['MARKET', 'ตลาด'], ['PROFIT', 'กำไร'], ['BUDGET', 'งบประมาณ'], ['STRATEGY', 'กลยุทธ์'], ['CUSTOMER', 'ลูกค้า'], ['BRAND', 'ตราสินค้า'], ['INVEST', 'ลงทุน'], ['MANAGER', 'ผู้จัดการ'], ['PRODUCT', 'ผลิตภัณฑ์'], ['SERVICE', 'บริการ'], ['REVENUE', 'รายได้'], ['LEADER', 'ผู้นำ'], ['PLANNING', 'การวางแผน'], ['TEAMWORK', 'การทำงานเป็นทีม'], ['DIGITAL', 'ดิจิทัล'], ['SUPPLY', 'อุปทาน'], ['DEMAND', 'อุปสงค์'], ['CONTRACT', 'สัญญา'], ['MEETING', 'การประชุม'], ['GOAL', 'เป้าหมาย'], ['FINANCE', 'การเงิน'], ['EXPORT', 'การส่งออก'], ['PARTNER', 'หุ้นส่วน'], ['VALUE', 'คุณค่า']];
  const wordsGame = (v, pub) => {
    let mode = 'scramble';
    const scram = (w) => { let s; do s = shuffle([...w]).join(''); while (s === w && w.length > 1); return s; };
    const run = () => quizGame(v, { slug: 'words', pub, title: 'เกมภาษา', sub: mode === 'scramble' ? 'เรียงตัวอักษรที่สลับไว้ให้เป็นคำศัพท์ แล้วเลือกคำที่ถูก' : 'เลือกคำศัพท์ภาษาอังกฤษที่ตรงกับความหมายภาษาไทย',
      make: (n) => shuffle(WORDS).slice(0, n).map(([en, th]) => mode === 'scramble' ? ({ en, th, answer: en, extra: th, opts: shuffle([en, ...shuffle(WORDS.filter(w => w[0] !== en && Math.abs(w[0].length - en.length) <= 2)).slice(0, 3).map(w => w[0])]), sc: scram(en) }) : ({ en, th, answer: en, opts: shuffle([en, ...shuffle(WORDS.filter(w => w[0] !== en)).slice(0, 3).map(w => w[0])]) })),
      render: (q) => `<div class="flex mb" style="justify-content:center"><div class="seg"><button class="${mode === 'scramble' ? 'on' : ''}" data-md="scramble">เรียงอักษร</button><button class="${mode === 'meaning' ? 'on' : ''}" data-md="meaning">จับคู่ความหมาย</button></div></div>${mode === 'scramble' ? `<div class="word-tiles">${[...q.sc].map(ch => `<span>${ch}</span>`).join('')}</div><p class="muted-text mb" style="text-align:center">คำใบ้: ${esc(q.th)} · ${q.en.length} ตัวอักษร</p>` : `<div class="word-th">${esc(q.th)}</div><p class="muted-text mb" style="text-align:center">ภาษาอังกฤษคือคำใด</p>`}`,
      onRender: () => $$('[data-md]').forEach(b => b.onclick = () => { if (b.dataset.md !== mode) { mode = b.dataset.md; run(); } }) });
    run();
  };
  route('/tools/words', (v) => wordsGame(v, false), { nav: '/tools', crumbs: cr('เกมภาษา') });
  /* นักศึกษาสแกน QR เพื่อฝึกเล่นเองบนมือถือ (ไม่ต้องเข้าสู่ระบบ ไม่ส่งข้อมูลกลับ) */
  route('/play/:g', (root, { g }) => { root.innerHTML = '<div class="qg-pub" id="qgp"></div>'; const host = $('#qgp');
    if (g === 'flags') quizGame(host, flagsCfg(true)); else if (g === 'words') wordsGame(host, true); else host.innerHTML = '<div class="empty">ไม่พบเกมนี้</div>'; }, { public: true });
})();
