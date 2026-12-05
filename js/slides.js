/* อ่านหัวข้อจากไฟล์สไลด์ (.pptx / .pdf / .zip ของโฟลเดอร์) เพื่อเติมแผนการสอน ทำงานในเบราว์เซอร์ทั้งหมด */
(function () {
  const SC = window.SC;
  const XP = (t) => new DOMParser().parseFromString(t, 'application/xml');
  const T = (n, name) => [...n.getElementsByTagName(name)];
  const tidy = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const ACT_RE = /กิจกรรม|แบบฝึกหัด|ใบงาน|workshop|quiz|ควิซ|แบบทดสอบ|งานกลุ่ม|การบ้าน|assignment|exercise|ระดมสมอง|อภิปราย|discussion|case study|กรณีศึกษา|นำเสนอ/i;

  function textOfSp(sp) { return tidy(T(sp, 'a:p').map(p => T(p, 'a:t').map(t => t.textContent).join('')).filter(Boolean).join(' · ')); }
  function slideParts(xmlText) {
    const d = XP(xmlText); let title = '', sub = '', body = [];
    T(d, 'p:sp').forEach(sp => { const ph = sp.getElementsByTagName('p:ph')[0]; const ty = ph ? (ph.getAttribute('type') || 'body') : '';
      const tx = textOfSp(sp); if (!tx) return;
      if (/title|ctrTitle/i.test(ty) && !title) title = tx; else if (ty === 'subTitle' && !sub) sub = tx; else body.push(tx); });
    if (!title && body.length) title = body.shift();
    return { title, sub, body };
  }

  async function readPptx(bytes) {
    const z = await SC.unzip(bytes); let order = [];
    try {
      const pres = XP(await z.read('ppt/presentation.xml')); const rels = XP(await z.read('ppt/_rels/presentation.xml.rels'));
      const map = {}; T(rels, 'Relationship').forEach(r => map[r.getAttribute('Id')] = 'ppt/' + r.getAttribute('Target').replace(/^\/?ppt\//, '').replace(/^\.\//, ''));
      order = T(pres, 'p:sldId').map(s => map[s.getAttribute('r:id')]).filter(Boolean);
    } catch (e) {}
    if (!order.length) order = Object.keys(z.files).filter(k => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
    const slides = []; for (const k of order) { if (!z.files[k]) continue; slides.push(slideParts(await z.read(k))); }
    let meta = ''; try { meta = tidy((XP(await z.read('docProps/core.xml')).getElementsByTagName('dc:title')[0] || {}).textContent); } catch (e) {}
    return { slides, meta };
  }

  /* PDF: ใช้ pdf.js (เก็บไว้ในเว็บ) อ่านข้อความแต่ละหน้า แล้วถือว่าบรรทัดตัวใหญ่สุดคือหัวข้อของหน้า */
  let pdfLib = null;
  async function loadPdf() {
    if (!pdfLib) { pdfLib = await import(new URL('js/vendor/pdfjs/pdf.min.mjs', location.href).href); pdfLib.GlobalWorkerOptions.workerSrc = new URL('js/vendor/pdfjs/pdf.worker.min.mjs', location.href).href; }
    return pdfLib;
  }
  // อักษรไทยรูปพิเศษ (Private Use F700–F71A) ที่ฟอนต์ใช้วางวรรณยุกต์ → อักษรไทยปกติ
  const THAI_PUA = [0x0E10, 0x0E34, 0x0E35, 0x0E36, 0x0E37, 0x0E48, 0x0E49, 0x0E4A, 0x0E4B, 0x0E4C, 0x0E48, 0x0E49, 0x0E4A, 0x0E4B, 0x0E4C, 0x0E0D, 0x0E31, 0x0E4D, 0x0E47, 0x0E48, 0x0E49, 0x0E4A, 0x0E4B, 0x0E4C, 0x0E38, 0x0E39, 0x0E3A];
  const fixThai = (t) => t.replace(/[\uF700-\uF71A]/g, ch => String.fromCharCode(THAI_PUA[ch.charCodeAt(0) - 0xF700])).normalize('NFC');
  async function readPdf(bytes) {
    const lib = await loadPdf(); const doc = await lib.getDocument({ data: bytes, isEvalSupported: false }).promise; const slides = [];
    for (let n = 1; n <= Math.min(doc.numPages, 40); n++) {
      const page = await doc.getPage(n); const tc = await page.getTextContent();
      const items = tc.items.filter(x => x.str && x.str.trim()).map(x => ({ s: x.str, x: x.transform[4], w: x.width || 0, y: x.transform[5], h: Math.abs(x.height || Math.hypot(x.transform[2], x.transform[3])) || 10 }));
      items.sort((a, b) => b.y - a.y || a.x - b.x); const lines = [];
      items.forEach(it => { const ln = lines.find(l => Math.abs(l.y - it.y) < Math.max(l.h, it.h) * 0.8); if (ln) { ln.parts.push(it); ln.h = Math.max(ln.h, it.h); } else lines.push({ y: it.y, h: it.h, parts: [it] }); });
      const L = lines.map(l => { const ps = l.parts.sort((a, b) => a.x - b.x); const raw = fixThai(ps.map((p, k) => (k && p.x - (ps[k - 1].x + ps[k - 1].w) > l.h * 0.2 ? ' ' : '') + p.s).join('')); return { h: l.h, t: /[\u0000-\u0008\u000e-\u001f\ufffd]/.test(raw) ? '' : tidy(raw) }; }).filter(l => l.t); // ข้ามบรรทัดที่อักษรถอดไม่ได้ (ฟอนต์ไม่มีตารางแปลงอักษร)
      if (!L.length) { slides.push({ title: '', sub: '', body: [] }); continue; }
      const maxH = Math.max(...L.map(l => l.h)); const ti = L.findIndex(l => l.h >= maxH * 0.92);
      let title = L[ti].t; let j = ti + 1; while (L[j] && L[j].h >= maxH * 0.92 && title.length < 90) { title += ' ' + L[j].t; j++; }
      const rest = L.filter((l, i) => i < ti || i >= j).sort((a, b) => b.h - a.h);
      slides.push({ title, sub: rest[0] ? rest[0].t : '', body: rest.slice(1, 6).map(l => l.t) });
      page.cleanup && page.cleanup();
    }
    let meta = ''; try { meta = tidy((await doc.getMetadata()).info?.Title || ''); } catch (e) {}
    doc.destroy && doc.destroy();
    return { slides, meta };
  }
  /* สไลด์ที่เป็นภาพทั้งหน้า (เช่น ส่งออกจาก Canva) ไม่มีข้อความให้อ่าน: อ่านหัวข้อจากภาพหน้าแรกด้วย OCR (Tesseract ทำงานในเครื่อง ไม่ส่งไฟล์ออกไปไหน) */
  let ocrWorker = null;
  const V = 'js/vendor/tesseract/';
  const loadScript = (src) => new Promise((res, rej) => { if (window.Tesseract) return res(); const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(sc); });
  async function getOcr() {
    if (ocrWorker) return ocrWorker;
    await loadScript(new URL(V + 'tesseract.min.js', location.href).href);
    const simd = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
    ocrWorker = window.Tesseract.createWorker(['tha', 'eng'], 1, {
      workerPath: new URL(V + 'worker.min.js', location.href).href, workerBlobURL: false,
      corePath: new URL(V + (simd ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js'), location.href).href,
      langPath: new URL(V + 'lang', location.href).href, gzip: false,
    });
    return ocrWorker;
  }
  async function ocrTitle(bytes) {
    const lib = await loadPdf(); const doc = await lib.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise;
    try {
      const page = await doc.getPage(1); const vp0 = page.getViewport({ scale: 1 }); const vp = page.getViewport({ scale: Math.min(3, 1800 / vp0.width) });
      const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      const w = await getOcr(); const { data } = await w.recognize(cv, {}, { blocks: true, text: false });
      const lines = [];
      (data.blocks || []).forEach(b => (b.paragraphs || []).forEach(pg => (pg.lines || []).forEach(l => {
        const t = tidy(String(l.text || '').replace(/\s+/g, ' ').replace(/(?<=[฀-๿]) (?=[฀-๿])/g, ''));
        const letters = (t.match(/[A-Za-zก-ฮ]/g) || []).length;
        if (l.confidence >= 55 && letters >= 4 && letters / t.length > 0.6) lines.push({ t, h: l.bbox.y1 - l.bbox.y0, y: l.bbox.y0 });
      })));
      if (!lines.length) return '';
      const maxH = Math.max(...lines.map(l => l.h)); const big = lines.filter(l => l.h >= maxH * 0.75).sort((a, b) => a.y - b.y);
      let title = big[0].t; for (let i = 1; i < big.length && title.length < 70; i++) if (big[i].y - big[i - 1].y < maxH * 2.2) title += ' ' + big[i].t; else break;
      return title.slice(0, 120);
    } finally { doc.destroy && doc.destroy(); }
  }
  function pdfTitle(bytes) {
    const s = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 400000))) + new TextDecoder('latin1').decode(bytes.subarray(Math.max(0, bytes.length - 200000)));
    let m = s.match(/\/Title\s*<([0-9A-Fa-f\s]+)>/); if (m) { const h = m[1].replace(/\s/g, ''); if (/^feff/i.test(h)) { let o = ''; for (let i = 4; i + 3 < h.length; i += 4) o += String.fromCharCode(parseInt(h.substr(i, 4), 16)); return tidy(o); } }
    m = s.match(/\/Title\s*\(((?:\\.|[^\\)])*)\)/); if (m) { const raw = m[1].replace(/\\([nrtbf()\\])/g, '$1'); if (raw.startsWith('þÿ')) { let o = ''; for (let i = 2; i + 1 < raw.length; i += 2) o += String.fromCharCode(raw.charCodeAt(i) * 256 + raw.charCodeAt(i + 1)); return tidy(o); } if (/^[\x20-\x7e]+$/.test(raw)) return tidy(raw); }
    m = s.match(/<dc:title>[\s\S]*?<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/); if (m) { try { return tidy(new TextDecoder().decode(Uint8Array.from(m[1], c => c.charCodeAt(0)))); } catch (e) {} }
    return '';
  }

  const WEEK_RE = /(?:week|wk|สัปดาห์(?:ที่)?|ครั้งที่|บทที่|บท|chapter|ch|lesson|lecture|unit|module|topic|หน่วยที่|หน่วย)\s*[-_.:#]?\s*(\d{1,2})(?!\d)/i;
  const weekOf = (s) => { const m = String(s || '').match(WEEK_RE); return m ? +m[1] : 0; };
  const baseName = (n) => n.split('/').pop().replace(/\.[^.]+$/, '');
  const cleanTopic = (s) => tidy(String(s || '').replace(WEEK_RE, '').replace(/^[\s\d._\-:–|]+/, '').replace(/^[:\-–|·\s]+|[:\-–|·\s]+$/g, ''));

  async function infoOf(name, bytes, course) {
    const ext = (name.split('.').pop() || '').toLowerCase(); const fileBase = baseName(name);
    const out = { file: name.split('/').pop(), week: 0, weekFrom: '', topic: '', activity: '', slides: 0, note: '' };
    let slides = [], meta = '';
    try {
      if (ext === 'pptx' || ext === 'ppsx') ({ slides, meta } = await readPptx(bytes));
      else if (ext === 'pdf') { try { ({ slides, meta } = await readPdf(bytes.slice())); } catch (e) { console.warn(e); meta = pdfTitle(bytes); } }
    } catch (e) { out.note = 'อ่านเนื้อหาไฟล์ไม่ได้ ใช้ชื่อไฟล์แทน'; }
    out.slides = slides.length;
    // สัปดาห์: ชื่อไฟล์ > หน้าแรก > ชื่อเอกสาร
    const fw = weekOf(fileBase) || (/^(\d{1,2})(?!\d)/.exec(fileBase) || [])[1];
    if (fw) { out.week = +fw; out.weekFrom = 'ชื่อไฟล์'; }
    else { const s0 = slides.slice(0, 2).map(x => [x.title, x.sub, ...x.body.slice(0, 3)].join(' ')).join(' '); const w = weekOf(s0) || weekOf(meta); if (w) { out.week = w; out.weekFrom = 'ในสไลด์'; } }
    // หัวข้อ: ชื่อสไลด์หน้าแรกที่ไม่ใช่ชื่อวิชา
    const isCourse = (t) => { const x = t.toLowerCase(); return !t || (course && ((course.name && x.includes(course.name.toLowerCase())) || (course.code && x.replace(/\s/g, '').includes(course.code.toLowerCase().replace(/\s/g, ''))))) || /^(สวัสดี|welcome|agenda|outline|สารบัญ|หัวข้อ|เนื้อหา|ขอบคุณ|thank you|q ?& ?a)$/i.test(t) || /^(สไลด์?|slide|powerpoint|presentation|งานนำเสนอ|untitled|microsoft|ชื่อเรื่อง|ไม่มีชื่อ)(\s*\d+)?(\s|$)/i.test(t); };
    const cands = [];
    if (slides[0]) cands.push(slides[0].title, slides[0].sub, ...slides[0].body.slice(0, 2));
    if (slides[1]) cands.push(slides[1].title);
    cands.push(meta, fileBase);
    const okT = (t) => t && t.length >= 3 && t.length <= 160 && !isCourse(t) && !/^\d+$/.test(t) && !/^(อ\.|ดร\.|ผศ\.|รศ\.|ศ\.|อาจารย์)/.test(t);
    for (const c0 of cands.slice(0, -1)) { const t = cleanTopic(c0); if (okT(t)) { out.topic = t; break; } }
    // ไม่มีข้อความในสไลด์ (เป็นภาพ) → อ่านจากภาพหน้าแรก
    if (!out.topic && ext === 'pdf' && bytes.length && !slides.some(x => x.title)) { try { const t = cleanTopic(await ocrTitle(bytes)); if (okT(t)) { out.topic = t; out.note = 'หัวข้ออ่านจากภาพสไลด์หน้าแรก ควรตรวจทานตัวสะกด'; } } catch (e) { console.warn('ocr', e); } }
    if (!out.topic) { const t = cleanTopic(fileBase); if (okT(t)) out.topic = t; }
    // กิจกรรม: สไลด์ที่มีคำว่ากิจกรรม ใบงาน แบบฝึกหัด ฯลฯ
    const acts = []; slides.forEach(x => { if (ACT_RE.test(x.title) && !acts.includes(x.title)) acts.push(cleanTopic(x.title)); });
    out.activity = acts.filter(Boolean).slice(0, 3).join(', ').slice(0, 200);
    return out;
  }

  const SLIDE_EXT = /\.(pptx|ppsx|pdf|ppt|key)$/i;
  /* รับรายการไฟล์ (รวม .zip) คืนข้อมูลรายไฟล์ เรียงตามชื่อ */
  /* ข้อความใน PDF เป็นบรรทัด (ใช้กับการนำเข้ารายการงาน) */
  SC.pdfLines = async function (bytes) {
    const lib = await loadPdf(); const doc = await lib.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise; const out = [];
    for (let n = 1; n <= Math.min(doc.numPages, 30); n++) {
      const tc = await (await doc.getPage(n)).getTextContent(); const its = tc.items.filter(x => x.str && x.str.trim()).map(x => ({ s: x.str, x: x.transform[4], w: x.width || 0, y: x.transform[5], h: Math.abs(x.height) || 10 }));
      its.sort((a, b) => b.y - a.y || a.x - b.x); const lines = [];
      its.forEach(it => { const ln = lines.find(l => Math.abs(l.y - it.y) < Math.max(l.h, it.h) * 0.6); if (ln) ln.parts.push(it); else lines.push({ y: it.y, h: it.h, parts: [it] }); });
      lines.forEach(l => { const ps = l.parts.sort((a, b) => a.x - b.x); const cells = []; let cur = ''; ps.forEach((p, k) => { const gap = k ? p.x - (ps[k - 1].x + ps[k - 1].w) : 0; if (k && gap > l.h * 1.5) { cells.push(cur); cur = p.s; } else cur += (k && gap > l.h * 0.2 ? ' ' : '') + p.s; }); cells.push(cur); out.push(cells.map(x => fixThai(tidy(x)))); });
    }
    doc.destroy && doc.destroy(); return out;
  };
  SC.readSlides = async function (fileList, course, onProgress) {
    const items = [];
    for (const f of fileList) {
      if (/\.zip$/i.test(f.name)) {
        const z = await SC.unzip(new Uint8Array(await f.arrayBuffer()));
        for (const k of Object.keys(z.files)) { if (k.endsWith('/') || /(^|\/)(__MACOSX|\.)/.test(k) || !SLIDE_EXT.test(k)) continue; items.push({ name: k, get: () => z.readBytes(k) }); }
      } else if (SLIDE_EXT.test(f.name)) items.push({ name: f.name, get: async () => new Uint8Array(await f.arrayBuffer()) });
    }
    items.sort((a, b) => a.name.localeCompare(b.name, 'th', { numeric: true }));
    const out = [];
    for (const [i, it] of items.entries()) {
      onProgress && onProgress(i + 1, items.length);
      const ext = it.name.split('.').pop().toLowerCase();
      if (ext === 'ppt' || ext === 'key') { const r = await infoOf(it.name, new Uint8Array(0), course); r.note = 'ไฟล์ .' + ext + ' อ่านเนื้อหาไม่ได้ ใช้ชื่อไฟล์แทน (บันทึกเป็น .pptx เพื่อดึงหัวข้อได้)'; out.push(r); continue; }
      try { const bytes = await it.get(); const r = await infoOf(it.name, bytes, course); r.blob = new Blob([bytes], { type: SC.mimeOf ? SC.mimeOf(it.name) : '' }); out.push(r); } catch (e) { const r = await infoOf(it.name, new Uint8Array(0), course); r.note = 'อ่านไฟล์ไม่ได้ ใช้ชื่อไฟล์แทน'; out.push(r); }
    }
    // ไฟล์ที่หาสัปดาห์ไม่ได้: ใส่ต่อจากลำดับไฟล์
    const used = new Set(out.filter(r => r.week).map(r => r.week)); let next = 1;
    out.forEach(r => { if (!r.week) { while (used.has(next)) next++; r.week = next; used.add(next); r.weekFrom = 'ลำดับไฟล์'; } });
    return out.sort((a, b) => a.week - b.week);
  };
})();

/* เก็บไฟล์สื่อการสอนไว้ในเครื่อง (IndexedDB ใหญ่กว่า localStorage มาก) และเปิดดูสื่อ */
(function () {
  const SC = window.SC;
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('spu-sc-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('files', mode); const st = t.objectStore('files'); const req = fn(st); t.oncomplete = () => ok(req && req.result); t.onerror = () => no(t.error); }); };
  SC.fileStore = {
    put: (k, blob) => tx('readwrite', st => st.put(blob, k)),
    get: (k) => tx('readonly', st => st.get(k)).catch(() => null),
    del: (k) => tx('readwrite', st => st.delete(k)),
    keys: () => tx('readonly', st => st.getAllKeys()).then(k => new Set(k || [])).catch(() => new Set()),
  };
  const baseOf = (n) => String(n).split('/').pop();
  SC.matHasFile = (cid, m, keys) => /^https?:\/\//i.test(m.url || '') || keys.has('mat:' + m.id) || (m.fileKey && keys.has(m.fileKey)) || keys.has(cid + '|' + m.title);
  /* แนบไฟล์หลายไฟล์ (หรือ .zip) ให้สื่อที่มีชื่อไฟล์ตรงกัน */
  SC.attachMaterialFiles = async function (c, fileList) {
    const mats = SC.D().materials[c.id] || []; const entries = [];
    for (const f of fileList) {
      if (/\.zip$/i.test(f.name)) { const z = await SC.unzip(new Uint8Array(await f.arrayBuffer())); for (const k of Object.keys(z.files)) { if (k.endsWith('/') || /(^|\/)(__MACOSX|\.)/.test(k)) continue; entries.push({ name: baseOf(k), get: async () => new Blob([await z.readBytes(k)], { type: SC.mimeOf(k) }) }); } }
      else entries.push({ name: f.name, get: async () => f });
    }
    const norm = (s) => String(s).normalize('NFC').trim().toLowerCase();
    let ok = 0; const miss = [];
    for (const e of entries) {
      const n = norm(e.name), stem = n.replace(/\.[^.]+$/, '');
      const hit = mats.filter(m => norm(m.title) === n || (m.fileKey && norm(baseOf(m.fileKey.split('|').slice(1).join('|'))) === n) || norm(m.fileName || '') === n || norm(m.title) === stem);
      if (!hit.length) { miss.push(e.name); continue; }
      const blob = await e.get();
      for (const m of hit) { await SC.fileStore.put('mat:' + m.id, blob); m.fileName = e.name; }
      ok++;
    }
    SC.save(); return { ok, miss };
  };
  const MIME = { pdf: 'application/pdf', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', ppsx: 'application/vnd.openxmlformats-officedocument.presentationml.slideshow', ppt: 'application/vnd.ms-powerpoint', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', mp4: 'video/mp4', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' };
  SC.mimeOf = (name) => MIME[(String(name).split('.').pop() || '').toLowerCase()] || 'application/octet-stream';

  // ลิงก์ Google Drive / Slides / Docs / YouTube → ลิงก์แสดงตัวอย่างที่ฝังในหน้าได้
  function embedOf(u) {
    let m;
    if ((m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([\w-]{10,})/))) return 'https://drive.google.com/file/d/' + m[1] + '/preview';
    if ((m = u.match(/docs\.google\.com\/(presentation|document|spreadsheets)\/d\/([\w-]{10,})/))) return `https://docs.google.com/${m[1]}/d/${m[2]}/${m[1] === 'presentation' ? 'embed' : 'preview'}`;
    if ((m = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/))) return 'https://www.youtube.com/embed/' + m[1];
    if (/\.pdf(\?|#|$)/i.test(u)) return u;
    return '';
  }
  function viewer(title, src, href) {
    SC.modal({ title, wide: true, body: `<div class="mat-view"><iframe src="${SC.esc(src)}" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="no-referrer"></iframe></div>`,
      foot: `<a class="btn btn-ghost" href="${SC.esc(href)}" target="_blank" rel="noopener">${SC.ic('eye')}เปิดในแท็บใหม่</a><span class="grow"></span><button class="btn btn-primary" data-close>ปิด</button>` });
  }
  SC.openMaterial = async function (cid, m, asStudent) {
    const url = String(m.url || '');
    if (/^https?:\/\//i.test(url)) { const e = embedOf(url); if (e) viewer(m.title, e, url); else window.open(url, '_blank', 'noopener'); return; }
    const w = asStudent ? null : window.open('', '_blank'); // เปิดแท็บก่อน เพื่อไม่ให้เบราว์เซอร์บล็อกป๊อปอัป
    const blob = asStudent ? null : (await SC.fileStore.get('mat:' + m.id)) || (m.fileKey && await SC.fileStore.get(m.fileKey)) || (await SC.fileStore.get(cid + '|' + m.title));
    if (blob) {
      const file = blob.type ? blob : new Blob([blob], { type: SC.mimeOf(m.title) }); const u = URL.createObjectURL(file);
      if (/pdf|image|video|text/.test(file.type)) { w.location.href = u; } else { w && w.close(); const a = document.createElement('a'); a.href = u; a.download = (m.fileName || m.title); document.body.appendChild(a); a.click(); a.remove(); SC.toast('ดาวน์โหลดไฟล์แล้ว เปิดด้วย PowerPoint ได้เลย'); }
      setTimeout(() => URL.revokeObjectURL(u), 60000); return;
    }
    w && w.close();
    SC.toast(asStudent ? 'อาจารย์ยังไม่ได้แนบลิงก์ของสื่อนี้' : 'ยังไม่มีไฟล์ของสื่อนี้ในเครื่องนี้ กด "แก้ไข" เพื่อแนบไฟล์ หรือวางลิงก์ Google Drive ที่แชร์แล้ว', 'err');
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open-mat]'); if (!b) return; e.preventDefault();
    const [cid, mid] = b.dataset.openMat.split('|'); const m = (SC.D().materials[cid] || []).find(x => x.id === mid); if (m) SC.openMaterial(cid, m, b.hasAttribute('data-student'));
  });
})();
