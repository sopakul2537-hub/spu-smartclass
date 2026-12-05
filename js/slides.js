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
      else if (ext === 'pdf') meta = pdfTitle(bytes);
    } catch (e) { out.note = 'อ่านเนื้อหาไฟล์ไม่ได้ ใช้ชื่อไฟล์แทน'; }
    out.slides = slides.length;
    // สัปดาห์: ชื่อไฟล์ > หน้าแรก > ชื่อเอกสาร
    const fw = weekOf(fileBase) || (/^(\d{1,2})(?!\d)/.exec(fileBase) || [])[1];
    if (fw) { out.week = +fw; out.weekFrom = 'ชื่อไฟล์'; }
    else { const s0 = slides.slice(0, 2).map(x => [x.title, x.sub, ...x.body.slice(0, 3)].join(' ')).join(' '); const w = weekOf(s0) || weekOf(meta); if (w) { out.week = w; out.weekFrom = 'ในสไลด์'; } }
    // หัวข้อ: ชื่อสไลด์หน้าแรกที่ไม่ใช่ชื่อวิชา
    const isCourse = (t) => { const x = t.toLowerCase(); return !t || (course && ((course.name && x.includes(course.name.toLowerCase())) || (course.code && x.replace(/\s/g, '').includes(course.code.toLowerCase().replace(/\s/g, ''))))) || /^(สวัสดี|welcome|agenda|outline|สารบัญ|หัวข้อ|เนื้อหา)$/i.test(t); };
    const cands = [];
    if (slides[0]) cands.push(slides[0].title, slides[0].sub, ...slides[0].body.slice(0, 2));
    if (slides[1]) cands.push(slides[1].title);
    cands.push(meta, fileBase);
    for (const c0 of cands) { const t = cleanTopic(c0); if (t && t.length >= 3 && t.length <= 160 && !isCourse(t) && !/^\d+$/.test(t) && !/^(อ\.|ดร\.|ผศ\.|รศ\.|ศ\.|อาจารย์)/.test(t)) { out.topic = t; break; } }
    // กิจกรรม: สไลด์ที่มีคำว่ากิจกรรม ใบงาน แบบฝึกหัด ฯลฯ
    const acts = []; slides.forEach(x => { if (ACT_RE.test(x.title) && !acts.includes(x.title)) acts.push(cleanTopic(x.title)); });
    out.activity = acts.filter(Boolean).slice(0, 3).join(', ').slice(0, 200);
    return out;
  }

  const SLIDE_EXT = /\.(pptx|ppsx|pdf|ppt|key)$/i;
  /* รับรายการไฟล์ (รวม .zip) คืนข้อมูลรายไฟล์ เรียงตามชื่อ */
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
      try { out.push(await infoOf(it.name, await it.get(), course)); } catch (e) { const r = await infoOf(it.name, new Uint8Array(0), course); r.note = 'อ่านไฟล์ไม่ได้ ใช้ชื่อไฟล์แทน'; out.push(r); }
    }
    // ไฟล์ที่หาสัปดาห์ไม่ได้: ใส่ต่อจากลำดับไฟล์
    const used = new Set(out.filter(r => r.week).map(r => r.week)); let next = 1;
    out.forEach(r => { if (!r.week) { while (used.has(next)) next++; r.week = next; used.add(next); r.weekFrom = 'ลำดับไฟล์'; } });
    return out.sort((a, b) => a.week - b.week);
  };
})();
