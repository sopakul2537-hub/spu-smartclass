/* ส่วนเพิ่มชุดที่ 1: ระบบข้อสอบในรายวิชา, ประกาศและการสื่อสาร, ตารางสอน, ประวัติคะแนน */
(function () {
  const { ic, $, $$, esc, fmtDate, fmtTime, fmtDT, today, uid, nowLocal, toast, modal, confirmBox, qrModal, exportRows, parseCSV, download,
    D, student, course, sname, courseStudents, courseAssign, me, route, go, render, pageHead, save, TH_M } = window.SC;

  /* =====================================================================
     1) ระบบข้อสอบในรายวิชา
     ===================================================================== */
  const QTYPE = { single: 'เลือกตอบข้อเดียว', multi: 'เลือกได้หลายข้อ', tf: 'ถูก/ผิด', short: 'เติมคำตอบสั้น' };
  const bank = (cid) => (D().qbank[cid] = D().qbank[cid] || []);
  const examsOf = (cid) => D().exams.filter(x => x.courseId === cid);
  const qById = (cid, id) => bank(cid).find(q => q.id === id);
  const examTotal = (ex) => ex.qids.reduce((s, id) => s + (qById(ex.courseId, id)?.points || 0), 0);
  const norm = (v) => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  function gradeAnswer(q, a) {
    if (!q) return 0;
    if (q.type === 'multi') return Array.isArray(a) && Array.isArray(q.answer) && a.length === q.answer.length && a.every(x => q.answer.includes(x)) ? q.points : 0;
    if (q.type === 'short') return String(q.answer).split('|').some(x => norm(x) === norm(a)) ? q.points : 0;
    return a != null && a === q.answer ? q.points : 0;
  }
  function examStatus(ex) { const n = nowLocal(); if (ex.status === 'draft') return ['ฉบับร่าง', 'b-grey']; if (ex.status === 'ready') return ['พร้อมเปิดสอบ', 'b-blue']; if (ex.status === 'closed' || (ex.close && n > ex.close)) return ['ปิดแล้ว', 'b-grey']; if (ex.open && n < ex.open) return ['รอเปิด', 'b-blue']; return ['เปิดสอบ', 'b-ok']; }
  const scaled = (ex, raw) => { const a = D().assignments.find(x => x.id === ex.assignId); const tot = examTotal(ex) || 1; return a ? Math.round(raw / tot * a.max * 100) / 100 : raw; };

  // ข้อมูลตัวอย่างผลสอบ (ครั้งแรกเท่านั้น)
  (function seedAttempts() {
    const ex = D().exams.find(x => x.id === 'ex1'); if (!ex || ex.attempts.length || D()._examSeeded) return;
    const ids = (D().enroll.c1 || []).slice(0, 8); let r = 7;
    const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    ids.forEach((sid, i) => { const answers = {}; ex.qids.forEach(id => { const q = qById('c1', id); if (!q) return; if (q.type === 'multi') answers[id] = rnd() < .6 ? [...q.answer] : [q.options[0]]; else answers[id] = rnd() < .7 ? q.answer : q.options?.[0]; });
      const raw = ex.qids.reduce((s, id) => s + gradeAnswer(qById('c1', id), answers[id]), 0);
      ex.attempts.push({ sid, start: '2026-12-02T10:0' + i + ':00', at: '2026-12-02T10:1' + i + ':00', answers, raw, flags: i === 3 ? ['สลับหน้าจอ 4 ครั้ง'] : i === 6 ? ['หมดเวลา ส่งอัตโนมัติ'] : [], confirmed: false }); });
    ex.status = 'closed'; ex.open = '2026-12-02T10:00'; ex.close = '2026-12-02T10:30'; D()._examSeeded = true; save();
  })();

  const launched = (ex) => ex.status === 'open' || !!ex.open || ex.attempts.length > 0;
  function examsTab(b, c, q) {
    const sub = q.sub || 'create'; const all = examsOf(c.id); const nBank = all.filter(x => !launched(x)).length, nRun = all.filter(launched).length;
    const tab = (k, n, t, on) => `<a class="btn btn-sm ${on ? 'btn-primary' : 'btn-ghost'}" href="#/course/${c.id}/exams?sub=${k}" style="border:0"><span class="ex-step">${n}</span>${t}</a>`;
    const editing = sub === 'create' && q.e && all.find(x => x.id === q.e);
    const head = `<div class="flex mb ex-flow"><div class="seg">${tab('create', 1, editing ? 'แก้ไขข้อสอบ' : 'สร้างข้อสอบ', sub === 'create')}<span class="ex-arrow" aria-hidden="true">›</span>${tab('sets', 2, `คลังข้อสอบ (${nBank})`, sub === 'sets' || sub === 'bank')}<span class="ex-arrow" aria-hidden="true">›</span>${tab('rooms', 3, `ผลการสอบ (${nRun})`, sub === 'rooms')}</div></div>`;
    b.innerHTML = head + '<div id="exBody"></div>';
    const body = $('#exBody', b);
    if (sub === 'sets' || sub === 'bank') {
      body.innerHTML = `<div class="seg ex-inner mb"><a class="btn btn-sm ${sub === 'sets' ? 'btn-primary' : 'btn-ghost'}" href="#/course/${c.id}/exams?sub=sets" style="border:0">ชุดข้อสอบที่บันทึกไว้ (${nBank})</a><a class="btn btn-sm ${sub === 'bank' ? 'btn-primary' : 'btn-ghost'}" href="#/course/${c.id}/exams?sub=bank" style="border:0">คลังคำถามรายข้อ (${bank(c.id).length})</a></div><div id="exIn"></div>`;
      const inner = $('#exIn', body); if (sub === 'bank') bankView(inner, c); else setsView(inner, c);
    } else if (sub === 'rooms') roomsView(body, c, q.e);
    else examForm(c, editing || null, (ex) => { location.hash = `/course/${c.id}/exams?sub=sets`; }, body);
  }

  function setsView(body, c) {
    const draw = () => {
      const xs = examsOf(c.id).filter(x => !launched(x)); const vw = window.SC.viewOf('examsets');
      const tm = (ex) => ex.timing === 'none' ? 'ไม่จำกัดเวลา' : ex.timing === 'perq' ? `ข้อละ ${ex.secPerQ || 60} วินาที` : ex.minutes + ' นาที';
      const openBtn = (ex) => ex.status === 'open' ? `<button class="btn btn-soft btn-sm" data-close-ex="${ex.id}">ปิดห้องสอบ</button><button class="icon-btn" data-qr="${ex.id}" title="QR เข้าห้องสอบ">${ic('qr')}</button>` : `<button class="btn btn-primary btn-sm" data-open="${ex.id}">${ic('qr')}เปิดห้องสอบ</button>`;
      const acts = (ex) => `<button class="icon-btn" data-edit="${ex.id}" title="แก้ไข">${ic('edit')}</button><button class="icon-btn" data-del="${ex.id}" title="ลบ">${ic('trash')}</button>`;
      body.innerHTML = `<div class="flex mb view-bar" style="flex-wrap:wrap;gap:10px"><p class="muted-text small">ข้อสอบที่บันทึกแล้วรอเปิดสอบ เมื่อกดเปิดห้องสอบ ข้อสอบจะย้ายไปอยู่ในแถบผลการสอบ</p><div class="spacer"></div>${window.SC.viewToggle('examsets')}<a class="btn btn-primary" href="#/course/${c.id}/exams?sub=create">${ic('plus')}สร้างข้อสอบ</a></div>` +
        (!xs.length ? `<div class="card empty">${ic('award')}<p>ยังไม่มีข้อสอบที่รอเปิดสอบ</p><a class="btn btn-primary btn-sm mt-s" href="#/course/${c.id}/exams?sub=create">${ic('plus')}สร้างข้อสอบ</a></div>`
        : vw === 'list' ? `<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>ชุดข้อสอบ</th><th>สถานะ</th><th class="num">ข้อ</th><th class="num">คะแนน</th><th>เวลา</th><th>ส่งคะแนนเข้า</th><th class="num">ส่งแล้ว</th><th class="num">จัดการ</th></tr></thead><tbody>${xs.map(ex => { const st = examStatus(ex); const a = D().assignments.find(x => x.id === ex.assignId); return `<tr><td class="wrap"><b style="font-weight:500">${esc(ex.title)}</b>${ex.shuffle ? ' <span class="badge b-grey">สลับข้อ</span>' : ''}</td><td><span class="badge ${st[1]}">${st[0]}</span></td><td class="num mono">${ex.qids.length}</td><td class="num mono">${examTotal(ex)}</td><td class="small">${tm(ex)}</td><td class="small">${a ? esc(a.title) + ` (เต็ม ${a.max})` : '<span style="color:var(--bad)">ยังไม่ผูกหัวข้อ</span>'}</td><td class="num mono">${ex.attempts.length}</td><td class="actions-cell">${openBtn(ex)}${acts(ex)}</td></tr>`; }).join('')}</tbody></table></div></section>`
        : `<div class="grid g3">${xs.map(ex => { const st = examStatus(ex); const a = D().assignments.find(x => x.id === ex.assignId); return `<article class="card"><div class="card-pad"><div class="flex mb"><span class="badge ${st[1]}">${st[0]}</span>${ex.shuffle ? '<span class="badge b-grey">สลับข้อ</span>' : ''}</div><h3>${esc(ex.title)}</h3><p class="small muted-text mt-s">${ex.qids.length} ข้อ · ${examTotal(ex)} คะแนน · ${tm(ex)}</p><p class="small muted-text">ส่งคะแนนเข้า: ${a ? esc(a.title) + ` (เต็ม ${a.max})` : '<span style="color:var(--bad)">ยังไม่ผูกหัวข้อ</span>'}</p>${ex.open ? `<p class="small muted-text">ช่วงสอบ ${fmtDT(ex.open)}${ex.close ? ' – ' + fmtTime(ex.close) : ''}</p>` : ''}<p class="small mt-s"><b>${ex.attempts.length}</b> คนส่งแล้ว</p></div><div class="toolbar" style="border-top:1px solid var(--line-soft);border-bottom:0">${openBtn(ex)}<span class="grow"></span>${acts(ex)}</div></article>`; }).join('')}</div>`);
      window.SC.bindView(body, draw);
      $$('[data-edit]', body).forEach(x => x.onclick = () => { location.hash = `/course/${c.id}/exams?sub=create&e=${x.dataset.edit}`; });
      $$('[data-del]', body).forEach(x => x.onclick = async () => { const ex = D().exams.find(e => e.id === x.dataset.del); if (await confirmBox('ลบชุดข้อสอบ', `ลบ “${esc(ex.title)}” และผลสอบ ${ex.attempts.length} รายการ คะแนนที่ยืนยันเข้าสมุดคะแนนแล้วจะยังอยู่`, 'ลบ')) { D().exams = D().exams.filter(e => e !== ex); save(); draw(); } });
      $$('[data-qr]', body).forEach(x => x.onclick = () => { const ex = D().exams.find(e => e.id === x.dataset.qr); qrModal(ex.title, `${c.code} กลุ่ม ${c.section} · ${ex.minutes} นาที`, '#/x/' + ex.id); });
      $$('[data-close-ex]', body).forEach(x => x.onclick = () => { const ex = D().exams.find(e => e.id === x.dataset.closeEx); ex.status = 'closed'; ex.close = ex.close && ex.close < nowLocal() ? ex.close : nowLocal(); save(); draw(); toast('ปิดห้องสอบแล้ว'); });
      $$('[data-open]', body).forEach(x => x.onclick = () => { const ex = D().exams.find(e => e.id === x.dataset.open); openRoom(c, ex, () => { location.hash = `/course/${c.id}/exams?sub=rooms&e=${ex.id}`; }); });
    };
    draw();
  }

  function openRoom(c, ex, done) {
    if (!ex.qids.length) { toast('ชุดข้อสอบยังไม่มีคำถาม', 'err'); return; }
    if (!ex.assignId) { toast('กรุณาผูกหัวข้อการประเมินก่อนเปิดห้องสอบ', 'err'); return; }
    const end = new Date(Date.now() + (ex.minutes + 10) * 60000); end.setMinutes(end.getMinutes() - end.getTimezoneOffset());
    modal({ title: 'เปิดห้องสอบ', body: `<p class="mb"><b>${esc(ex.title)}</b> · ${ex.qids.length} ข้อ · ทำได้ ${ex.minutes} นาทีต่อคน</p><div class="row-2"><div class="field"><label>เริ่มเข้าห้องสอบได้</label><input class="input" type="datetime-local" id="o" value="${nowLocal()}"></div><div class="field"><label>ปิดรับคำตอบ</label><input class="input" type="datetime-local" id="cl" value="${end.toISOString().slice(0, 16)}"></div></div><div class="note">นักศึกษาสอบได้คนละ 1 ครั้ง ระบบบันทึกการสลับหน้าจอและส่งอัตโนมัติเมื่อหมดเวลา</div><div class="error-text" id="err"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">${ic('qr')}เปิดและแสดง QR</button>`,
      onMount: (el, close) => $('#ok', el).onclick = () => { const o = $('#o', el).value, cl = $('#cl', el).value; if (!o || !cl || cl <= o) { $('#err', el).textContent = 'เวลาปิดต้องหลังเวลาเริ่ม'; return; } Object.assign(ex, { status: 'open', open: o, close: cl }); save(); close(); done(); setTimeout(() => qrModal(ex.title, `${c.code} กลุ่ม ${c.section} · ${fmtTime(o)}–${fmtTime(cl)}`, '#/x/' + ex.id), 80); } });
  }

  /* แยกข้อสอบที่วางมาทั้งชุด: รองรับ "1. คำถาม / ก. ... / เฉลย: ข" และแบบ "- ตัวเลือก" ใส่ * หน้าข้อถูก */
  const TH_OPT = 'กขคงจฉชซ', EN_OPT = 'abcdefgh';
  function parseExamText(txt, pts) {
    const lines = String(txt || '').replace(/\r/g, '').split('\n');
    const blocks = []; let cur = null;
    const isQ = (l) => /^\s*(ข้อ\s*)?\d+\s*[.)]\s*\S/.test(l);
    for (const raw of lines) { const l = raw.trim(); if (!l) { if (cur && cur.length) { blocks.push(cur); cur = null; } continue; }
      if (isQ(l) && cur && cur.length > 1) { blocks.push(cur); cur = null; } (cur = cur || []).push(l); }
    if (cur && cur.length) blocks.push(cur);
    return blocks.map(L => {
      const q = L[0].replace(/^(ข้อ\s*)?\d+\s*[.)]\s*/, ''); const opts = []; let ansRaw = null; const star = [];
      L.slice(1).forEach(l => { const am = l.match(/^(เฉลย|คำตอบ|ตอบ|answer|ans)\s*[:：.]?\s*(.+)$/i); if (am) { ansRaw = am[2].trim(); return; }
        const om = l.match(/^(\*?)\s*(?:([ก-ฮ]|[a-hA-H])\s*[.)]|-|•)\s*(.+)$/); if (om) { if (om[1]) star.push(opts.length); opts.push(om[3].trim()); } });
      let answer, type, err = '';
      if (!opts.length) { type = 'short'; answer = ansRaw || ''; if (!answer) err = 'ไม่มีเฉลย'; }
      else {
        let idx = star.slice();
        if (ansRaw != null) { idx = ansRaw.split(/[,\s/และ]+/).filter(Boolean).map(t => { const ch = t.replace(/[.)]/g, '').toLowerCase(); let i = TH_OPT.indexOf(ch); if (i < 0) i = EN_OPT.indexOf(ch); if (i < 0 && /^\d+$/.test(ch)) i = +ch - 1; if (i < 0) i = opts.findIndex(o => o === t); return i; }).filter(i => i >= 0 && i < opts.length); }
        const isTF = opts.length === 2 && /^(ถูก|true)$/i.test(opts[0]) && /^(ผิด|false)$/i.test(opts[1]);
        type = isTF ? 'tf' : idx.length > 1 ? 'multi' : 'single'; answer = idx.length > 1 ? idx.map(i => opts[i]) : opts[idx[0]];
        if (!isTF && opts.length < 2) err = 'ตัวเลือกน้อยกว่า 2'; else if (!idx.length) err = 'ไม่มีเฉลย';
      }
      return { id: uid('qb'), q, type, options: type === 'short' ? [] : opts, answer, points: pts, err: q ? err : 'ไม่มีคำถาม', isNew: true };
    });
  }
  const PASTE_SAMPLE = '1. เมืองหลวงของประเทศไทยคืออะไร\nก. เชียงใหม่\nข. กรุงเทพมหานคร\nค. ขอนแก่น\nง. ภูเก็ต\nเฉลย: ข\n\n2. การวางแผนเป็นหน้าที่แรกของการจัดการ\nก. ถูก\nข. ผิด\nเฉลย: ก';

  // แสดงฟอร์มในหน้า (แถบสร้างข้อสอบ) แทนหน้าต่างซ้อน
  const inlineForm = (host, onCancel) => ({ title, body, foot, onMount }) => {
    host.innerHTML = `<section class="ex-inline xb-inline"><div class="xb-bar"><div class="xb-bar-t"><h3>${esc(title)}</h3><span class="small muted-text" id="xbState">ยังไม่ได้บันทึก กดบันทึกเมื่อเสร็จ</span></div><div class="xb-actions">${foot}</div></div>${body}</section>`;
    const close = () => { delete document.body.dataset.dirty; };
    host.addEventListener('input', () => { document.body.dataset.dirty = '1'; });
    host.querySelectorAll('[data-close]').forEach(b => b.onclick = async () => { if (document.body.dataset.dirty && !(await confirmBox('ทิ้งการแก้ไข', 'ข้อสอบที่กรอกไว้ยังไม่ได้บันทึก ต้องการล้างฟอร์มหรือไม่', 'ล้างฟอร์ม'))) return; close(); onCancel(); });
    onMount(host, close);
  };
  // อ่านข้อความจาก .pptx/.docx ในเบราว์เซอร์ (zip + deflate-raw) ไม่ส่งไฟล์ออกนอกเครื่อง
  async function officeText(file, ext) {
    const buf = new Uint8Array(await file.arrayBuffer()); const dv = new DataView(buf.buffer); const dec = new TextDecoder();
    let eocd = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('not zip');
    const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const files = {};
    for (let k = 0; k < n; k++) { const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      files[dec.decode(buf.subarray(p + 46, p + 46 + nl))] = { meth, csz, off }; p += 46 + nl + el + cl; }
    const read = async (name) => { const f = files[name]; if (!f) return ''; const lh = f.off; const start = lh + 30 + dv.getUint16(lh + 26, true) + dv.getUint16(lh + 28, true); const data = buf.subarray(start, start + f.csz);
      if (f.meth === 0) return dec.decode(data); const ds = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return await new Response(ds).text(); };
    const unx = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
    const paras = (xml, P, T) => xml.split(P).map(x => [...x.matchAll(T)].map(m => unx(m[1])).join('')).map(s => s.trim()).filter(Boolean).join('\n');
    if (ext === 'docx') return paras(await read('word/document.xml'), '</w:p>', /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g).slice(0, 60000);
    const slides = Object.keys(files).filter(k => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
    const out = []; for (const [i, k] of slides.entries()) { const t = paras(await read(k), '</a:p>', /<a:t>([^<]*)<\/a:t>/g); const nk = k.replace('slides/slide', 'notesSlides/notesSlide'); const nt = files[nk] ? paras(await read(nk), '</a:p>', /<a:t>([^<]*)<\/a:t>/g).replace(/^\d+$/gm, '').trim() : '';
      if (t || nt) out.push(`สไลด์ ${i + 1}\n${t}${nt ? `\n(โน้ตผู้สอน: ${nt})` : ''}`); }
    return out.join('\n\n').slice(0, 60000);
  }
  /* F = แบบทดสอบนอกรายวิชา (D().forms) ใช้ตัวสร้างเดียวกับข้อสอบในรายวิชา */
  const formItems = (F) => (F.questions || []).filter(q => q.type !== 'section').map(q => ({ ...q, type: q.type === 'dropdown' ? 'single' : QTYPE[q.type] ? q.type : 'short', options: q.options || [], answer: q.answer ?? '', points: +q.points || 0 }));
  function examForm(c, ex, done, host, F) {
    if (F) ex = { id: F.id, title: F.title, assignId: '', qids: [], minutes: F.minutes || 30, timing: F.timing || 'none', secPerQ: F.secPerQ, desc: F.desc, reveal: F.reveal, shuffleQ: F.shuffleQ, shuffleOpt: F.shuffleOpt, targetN: F.targetN, eqPoints: F.eqPoints, status: F.open ? 'open' : F.status === 'draft' ? 'draft' : 'closed', attempts: F.responses || [] };
    const isNew = !ex || (!!F && !D().forms.includes(F)); ex = ex || { id: uid('ex'), courseId: c.id, title: '', assignId: '', qids: [], minutes: 30, shuffle: false, open: '', close: '', status: 'draft', attempts: [] };
    const as = F ? [] : courseAssign(c.id); const locked = ex.attempts.length > 0;
    const pool = () => F ? Object.values(D().qbank || {}).flat() : bank(c.id);
    let items = F ? formItems(F).map(q => ({ ...q, isNew: false })) : ex.qids.map(id => qById(c.id, id)).filter(Boolean).map(q => ({ ...q, isNew: false }));
    let tab = 'paste'; let parsed = [];
    const usedBy = (aid) => examsOf(c.id).find(x => x.assignId === aid && x.id !== ex.id);
    const ansTxt = (q) => q.type === 'short' ? q.answer : [].concat(q.answer).map(a => { const i = (q.options || []).indexOf(a); return (i >= 0 && q.type !== 'tf' ? TH_OPT[i] + '. ' : '') + a; }).join(', ');
    (host ? inlineForm(host, () => { location.hash = F ? (isNew ? `/quizzes?sub=create&r=${Date.now()}` : '/quizzes?sub=sets') : isNew ? `/course/${c.id}/exams?sub=create&r=${Date.now()}` : `/course/${c.id}/exams?sub=sets`; }) : modal)({ title: isNew ? 'สร้างข้อสอบใหม่' : 'แก้ไขข้อสอบ · ' + ex.title, wide: true, body: `<div class="xb-wrap"><div class="xb-main"><section class="xb-head"><div class="xb-band"></div><div class="xb-head-in">${F ? `<div class="field"><label for="ti">ชื่อแบบทดสอบ</label><input class="input" id="ti" value="${esc(F.title)}" placeholder="เช่น แบบทดสอบก่อนเรียน บทที่ 1"><select id="as" hidden></select><div class="help">ผู้ทำแบบทดสอบเปิดได้จากลิงก์หรือ QR ที่ปุ่มแชร์ ไม่ต้องลงทะเบียนในรายวิชา</div></div>` : `<div class="field"><label for="as">หัวข้อการประเมิน</label><select class="input" id="as"><option value="">— เลือกหัวข้อการประเมินของรายวิชา —</option>${as.map(a => { const u = usedBy(a.id); return `<option value="${a.id}" ${a.id === ex.assignId ? 'selected' : ''}>${esc(a.title)} · เต็ม ${a.max}${u ? ' · มีชุดข้อสอบแล้ว' : ''}</option>`; }).join('')}</select><div class="help" id="asHelp">ชื่อข้อสอบใช้ตามหัวข้อการประเมิน คะแนนที่ยืนยันแล้วจะเข้าสมุดคะแนนของหัวข้อนี้ โดยแปลงตามสัดส่วนคะแนนเต็ม${as.length ? '' : ` · <a href="#/course/${c.id}/assignments">สร้างหัวข้อการประเมินก่อน</a>`}</div></div>`}<div class="field"><label for="ds">คำชี้แจง</label><textarea class="input" id="ds" rows="3" placeholder="คำแนะนำก่อนเริ่มทำข้อสอบ">${esc(ex.desc || '')}</textarea></div></div></section>
      ${locked ? '<div class="note warn mt">มีผู้สอบชุดนี้แล้ว จึงแก้ไขได้เฉพาะการตั้งค่า ไม่สามารถเปลี่ยนข้อสอบได้</div>' : `<section class="card xb-add"><div class="xb-add-h"><h4>${ic('plus')}เพิ่มข้อสอบ</h4></div><div class="ex-tabs" role="tablist"><button type="button" data-tab="paste">วางข้อสอบพร้อมเฉลย</button><button type="button" data-tab="one">สร้างทีละข้อ</button><button type="button" data-tab="ai">${ic('sparkles')}AI สร้างจากสไลด์</button></div><section class="ex-pane" id="pane"></section></section>`}
      <section class="card xb-list"><div class="xb-list-head"><h4>${ic('clipboard')}ข้อสอบในชุดนี้</h4><span class="small muted-text" id="sum"></span></div><div id="list"></div></section><div class="error-text" id="err"></div>
      </div><aside class="xb-side"><section class="card card-pad xb-box"><h4>${ic('star')}คะแนน</h4><div class="ex-calc"><div class="field"><label for="wt">${F ? 'คะแนนเต็มของแบบทดสอบ' : 'สัดส่วนคะแนน (คะแนนเต็มในสมุดคะแนน)'}</label><input class="input mono" type="number" min="0.5" step="0.5" id="wt" value="${F ? (F.fullScore || '') : (as.find(a => a.id === ex.assignId) || {}).max || ''}" placeholder="เช่น 50"></div><div class="field"><label for="nq">จำนวนข้อ</label><input class="input mono" type="number" min="1" step="1" id="nq" value="${ex.targetN || items.length || ''}" placeholder="เช่น 40"></div><div class="ex-res" id="calc"></div></div><label class="sv-switch ex-eq"><input type="checkbox" id="eq" ${ex.eqPoints === false ? '' : 'checked'}><i></i>ให้คะแนนเท่ากันทุกข้อ (คำนวณอัตโนมัติ)</label></section><section class="card card-pad xb-box"><h4>${ic('clock')}การจับเวลา</h4><div class="row-2"><div class="field"><label for="tm">รูปแบบการจับเวลา</label><select class="input" id="tm"><option value="total" ${ex.timing !== 'none' ? 'selected' : ''}>จับเวลารวมทั้งชุด</option><option value="perq" ${ex.timing === 'perq' ? 'selected' : ''}>จับเวลาต่อข้อ (ทำทีละข้อ)</option><option value="none" ${ex.timing === 'none' ? 'selected' : ''}>ไม่จำกัดเวลา (ทำได้จนปิดห้องสอบ)</option></select><div class="help" id="tmHelp"></div></div>
          <div class="field" id="miF"><label for="mi">เวลารวมทั้งชุด (นาที)</label><input class="input" type="number" min="1" id="mi" value="${ex.minutes || 30}"></div>
          <div class="field" id="psF"><label for="ps">เวลาต่อข้อ (วินาที)</label><input class="input mono" type="number" min="5" step="5" id="ps" value="${ex.secPerQ || 60}"><div class="help" id="psHelp"></div></div></div></section><section class="card card-pad xb-box"><h4>${ic('settings')}การเปิดสอบและการแสดงผล</h4><div class="row-2"><div class="field"><label for="st">สถานะ</label><select class="input" id="st">${(F ? [['draft', 'ฉบับร่าง'], ['open', 'เปิดรับคำตอบ'], ['closed', 'ปิดรับคำตอบ']] : [['draft', 'ฉบับร่าง'], ['ready', 'พร้อมเปิดสอบ'], ...(ex.status === 'open' ? [['open', 'เปิดสอบอยู่']] : []), ['closed', 'ปิดแล้ว']]).map(([k, t]) => `<option value="${k}" ${ex.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <div class="field"><label for="rv">การแสดงผล</label><select class="input" id="rv">${[['score', 'แสดงคะแนน ไม่แสดงเฉลย'], ['scoreAns', 'แสดงคะแนนและเฉลย'], ['none', 'ไม่แสดงคะแนน']].map(([k, t]) => `<option value="${k}" ${(ex.reveal || 'score') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div><label class="sv-switch"><input type="checkbox" id="sq" ${(ex.shuffleQ ?? ex.shuffle) ? 'checked' : ''}><i></i>สลับลำดับคำถาม</label><label class="sv-switch"><input type="checkbox" id="so" ${(ex.shuffleOpt ?? ex.shuffle) ? 'checked' : ''}><i></i>สลับลำดับตัวเลือก</label></section></aside></div>`,
      foot: `<button class="btn btn-ghost" data-close>${host && isNew ? 'ล้างฟอร์ม' : 'ยกเลิก'}</button><button class="btn btn-primary" id="ok">${ic('check')}${F ? 'บันทึกแบบทดสอบ' : host ? 'บันทึกเข้าคลังข้อสอบ' : 'บันทึกข้อสอบ'}</button>`,
      onMount: (el, close) => {
        const q$ = (sel) => el.querySelector(sel);
        const perqTotal = () => { const n = items.length || N(); const sec = Math.max(5, +q$('#ps').value || 60); return { n, sec, min: Math.ceil(n * sec / 60) }; };
        const syncTime = () => { const m = q$('#tm').value; q$('#mi').disabled = m === 'none'; q$('#miF').style.display = m === 'total' ? '' : 'none'; q$('#psF').style.display = m === 'perq' ? '' : 'none';
          q$('#tmHelp').textContent = m === 'none' ? 'นักศึกษาทำได้จนกว่าอาจารย์ปิดห้องสอบ' : m === 'perq' ? 'แสดงทีละข้อ หมดเวลาแล้วไปข้อถัดไปอัตโนมัติ ย้อนกลับไม่ได้' : 'นักศึกษาเห็นทุกข้อและส่งพร้อมกันภายในเวลารวมที่กำหนด';
          const t = perqTotal(); q$('#psHelp').innerHTML = t.n ? `${t.n} ข้อ × ${t.sec} วินาที = เวลารวมประมาณ <b>${t.min} นาที</b>` : 'ใส่จำนวนข้อหรือเพิ่มข้อสอบ ระบบจะคำนวณเวลารวมให้'; };
        q$('#tm').onchange = syncTime; q$('#ps').oninput = syncTime;
        el.addEventListener('input', () => { const st = document.getElementById('xbState'); if (st) { st.textContent = 'มีการแก้ไขที่ยังไม่ได้บันทึก'; st.className = 'small warn-text'; } });
        const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('th-TH', { maximumFractionDigits: 2 });
        const W = () => Math.max(0, +q$('#wt').value || 0); const N = () => Math.max(0, Math.floor(+q$('#nq').value || 0));
        const per = () => (W() && N() ? W() / N() : 0);
        const applyEq = () => { if (locked || !q$('#eq').checked || !per()) return; const v = Math.round(per() * 10000) / 10000; items.forEach(q => { q.points = v; }); };
        const drawCalc = () => { const w = W(), n = N(), have = items.length, raw = items.reduce((t, q) => t + (+q.points || 0), 0), eq = q$('#eq').checked; const box = q$('#calc');
          if (!w || !n) { box.innerHTML = '<span class="small muted-text">กรอกสัดส่วนคะแนนและจำนวนข้อ ระบบจะคำนวณคะแนนต่อข้อให้</span>'; return; }
          const diff = n - have;
          box.innerHTML = `<div class="big">${eq ? `ข้อละ ${fmt(w / n)} คะแนน` : `คูณ ${fmt(raw ? w / raw : 0)}`}</div><div class="small">${eq ? `${n} ข้อ × ${fmt(w / n)} = <b>${fmt(w)}</b> คะแนน` : `คะแนนดิบรวม ${fmt(raw)} → แปลงเป็น <b>${fmt(w)}</b> คะแนน`}</div><div class="small ${diff ? 'warn-text' : 'ok-text'}">ในชุดตอนนี้ ${have}/${n} ข้อ${diff > 0 ? ` · ยังขาด ${diff} ข้อ` : diff < 0 ? ` · เกิน ${-diff} ข้อ` : ' · ครบแล้ว'}</div>${!eq && have ? `<div class="small muted-text">ตัวอย่าง: ได้ ${fmt(raw * 0.8)}/${fmt(raw)} → ${fmt(w * 0.8)} คะแนน</div>` : ''}`; };
        const recalc = () => { applyEq(); drawList(); };
        q$('#wt').oninput = recalc; q$('#nq').oninput = recalc; q$('#eq').onchange = recalc;
        q$('#as').addEventListener('change', () => { const a = as.find(x => x.id === q$('#as').value); if (a) q$('#wt').value = a.max; recalc(); });
        const drawList = () => { syncTime(); const tot = items.reduce((t, q) => t + (+q.points || 0), 0); q$('#sum').textContent = `${items.length} ข้อ · คะแนนดิบรวม ${fmt(tot)}`; drawCalc(); const eqOn = q$('#eq').checked && per();
          const key = (q) => q.type === 'short' ? `<div class="xb-opts"><span class="xb-opt ok">${ic('check')}คำตอบที่ยอมรับ: ${esc(String(q.answer).split('|').join(' / '))}</span></div>` : `<div class="xb-opts">${(q.options || []).map((o, k) => { const ok = [].concat(q.answer).includes(o); return `<span class="xb-opt ${ok ? 'ok' : ''}">${q.type === 'tf' ? '' : `<b>${TH_OPT[k]}.</b> `}${esc(o)}${ok ? ic('check') : ''}</span>`; }).join('')}</div>`;
          q$('#list').innerHTML = items.length ? items.map((q, i) => `<div class="xb-item"><div class="xb-item-top"><span class="n">${i + 1}</span><div class="b"><div class="q">${esc(q.q)}</div><div class="xb-meta"><span class="badge b-grey">${QTYPE[q.type]}</span>${q.isNew ? '<span class="badge b-blue">ใหม่</span>' : ''}</div></div>${locked ? `<span class="small mono">${q.points} คะแนน</span>` : `<label class="pt"><input class="input input-sm mono" type="number" min="0" step="0.25" data-pt="${i}" value="${fmt(q.points)}" ${eqOn ? 'readonly title="คำนวณอัตโนมัติ ปิดตัวเลือกให้คะแนนเท่ากันเพื่อแก้เอง"' : ''} aria-label="คะแนนข้อ ${i + 1}"><span>คะแนน</span></label>`}</div>${key(q)}${locked ? '' : `<div class="xb-item-act"><button type="button" class="btn btn-ghost btn-sm" data-ed="${i}">${ic('edit')}แก้ไข</button><button type="button" class="icon-btn" data-up="${i}" aria-label="เลื่อนขึ้น" ${i ? '' : 'disabled'}>↑</button><button type="button" class="icon-btn" data-dn="${i}" aria-label="เลื่อนลง" ${i < items.length - 1 ? '' : 'disabled'}>↓</button><button type="button" class="icon-btn" data-cq="${i}" title="ทำสำเนา" aria-label="ทำสำเนาข้อ ${i + 1}">${ic('copy')}</button><button type="button" class="icon-btn" data-rm="${i}" title="ลบ" aria-label="ลบข้อ ${i + 1}">${ic('trash')}</button></div>`}</div>`).join('') : `<div class="xb-empty">${ic('clipboard')}<p>ยังไม่มีข้อสอบในชุดนี้</p><p class="small muted-text">วางข้อสอบพร้อมเฉลย สร้างทีละข้อ หรือให้ AI ช่วยออกข้อสอบจากด้านบน</p></div>`;
          el.querySelectorAll('[data-pt]').forEach(x => x.onchange = () => { items[+x.dataset.pt].points = Math.max(0, +x.value || 0); drawList(); });
          el.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { items.splice(+x.dataset.rm, 1); recalc(); });
          el.querySelectorAll('[data-up]').forEach(x => x.onclick = () => { const i = +x.dataset.up; [items[i - 1], items[i]] = [items[i], items[i - 1]]; drawList(); });
          el.querySelectorAll('[data-dn]').forEach(x => x.onclick = () => { const i = +x.dataset.dn; [items[i + 1], items[i]] = [items[i], items[i + 1]]; drawList(); });
          el.querySelectorAll('[data-cq]').forEach(x => x.onclick = () => { const i = +x.dataset.cq; items.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(items[i])), id: uid('qb'), from: undefined, isNew: true }); recalc(); });
          el.querySelectorAll('[data-ed]').forEach(x => x.onclick = () => editItem(+x.dataset.ed)); };
        const editItem = (i) => { const q = items[i];
          modal({ title: `แก้ไขข้อ ${i + 1}`, wide: true, body: `<div class="row-2"><div class="field"><label>ประเภท</label><select class="input" id="ety">${Object.entries(QTYPE).map(([k, t]) => `<option value="${k}" ${q.type === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div class="field"><label>คะแนน</label><input class="input mono" type="number" min="0" step="0.25" id="ept" value="${q.points}"></div></div><div class="field"><label>คำถาม</label><textarea class="input" id="eq2" rows="2">${esc(q.q)}</textarea></div><div id="eops"></div><div class="error-text" id="eer"></div>`,
            foot: '<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="eok">บันทึกข้อนี้</button>',
            onMount: (m, close) => { const z = (sel) => m.querySelector(sel); let opts = q.type === 'short' ? ['', '', '', ''] : (q.options || []).slice();
              const draw = () => { const ty = z('#ety').value; const box = z('#eops');
                if (ty === 'short') { box.innerHTML = `<div class="field"><label>คำตอบที่ถูก (หลายแบบคั่นด้วย |)</label><input class="input" id="eans" value="${esc(q.type === 'short' ? q.answer : '')}"></div>`; return; }
                const os = ty === 'tf' ? ['ถูก', 'ผิด'] : opts.length >= 2 ? opts : ['', '', '', '']; const ans = [].concat(q.answer);
                box.innerHTML = `<label class="lbl">ตัวเลือก (ติ๊กข้อที่ถูก)</label>${os.map((o, k) => `<div class="ex-opt"><input type="${ty === 'multi' ? 'checkbox' : 'radio'}" name="ecor" data-i="${k}" ${o && ans.includes(o) ? 'checked' : ''} aria-label="ตัวเลือก ${TH_OPT[k]} ถูก"><span class="k">${TH_OPT[k]}.</span><input class="input input-sm" data-eo="${k}" value="${esc(o)}" ${ty === 'tf' ? 'readonly' : ''}></div>`).join('')}${ty === 'tf' ? '' : `<button type="button" class="btn btn-ghost btn-sm mt-s" id="eadd">${ic('plus')}เพิ่มตัวเลือก</button>`}`;
                const ad = z('#eadd'); if (ad) ad.onclick = () => { opts = [...m.querySelectorAll('[data-eo]')].map(x => x.value).concat(''); draw(); }; };
              z('#ety').onchange = () => { if (z('#ety').value !== 'tf') opts = [...m.querySelectorAll('[data-eo]')].map(x => x.value); draw(); }; draw();
              z('#eok').onclick = () => { const ty = z('#ety').value, qt = z('#eq2').value.trim(); const er = (t) => { z('#eer').textContent = t; };
                if (!qt) return er('กรุณาพิมพ์คำถาม'); let options = [], answer;
                if (ty === 'short') { answer = z('#eans').value.trim(); if (!answer) return er('กรุณาใส่คำตอบที่ถูก'); }
                else { const rows = [...m.querySelectorAll('[data-eo]')].map(x => x.value.trim()); const cor = [...m.querySelectorAll('[name="ecor"]:checked')].map(x => +x.dataset.i);
                  options = rows.filter(Boolean); if (options.length < 2) return er('ต้องมีตัวเลือกอย่างน้อย 2 ข้อ'); if (new Set(options).size !== options.length) return er('มีตัวเลือกซ้ำกัน');
                  const ans = cor.map(k => rows[k]).filter(Boolean); if (!ans.length) return er('กรุณาติ๊กข้อที่ถูก'); answer = ty === 'multi' ? ans : ans[0]; }
                const nq = { ...q, type: ty, q: qt, options, answer, points: Math.max(0, +z('#ept').value || 0) };
                if (!q.isNew && !F) { nq.id = uid('qb'); nq.isNew = true; } items[i] = nq; close(); recalc(); toast('แก้ไขข้อสอบแล้ว'); }; } }); };
        const panes = {
          paste: () => `<h4>วางข้อคำถามทั้งชุด</h4><p class="small muted-text">คัดลอกข้อสอบพร้อมตัวเลือกและเฉลยมาวาง ระบบจะแยกเป็นรายข้อให้ตรวจสอบก่อนเพิ่มเข้าชุด</p><textarea class="input mono-ish" id="px" rows="9" placeholder="${esc(PASTE_SAMPLE)}"></textarea><div class="ex-row"><label class="pt"><span>คะแนนต่อข้อ</span><input class="input input-sm mono" type="number" min="0" step="0.5" id="pp" value="${per() ? fmt(per()) : 1}"></label><span class="grow"></span><button type="button" class="btn btn-ghost btn-sm" id="pchk">แยกเป็นรายข้อ</button><button type="button" class="btn btn-primary btn-sm" id="padd" disabled>เพิ่มเข้าชุด</button></div><div id="pv"></div>`,
          one: () => `<h4>สร้างทีละข้อ</h4><div class="row-2"><div class="field"><label for="oty">ประเภท</label><select class="input" id="oty">${Object.entries(QTYPE).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></div><div class="field"><label for="opt">คะแนน</label><input class="input mono" type="number" min="0" step="0.5" id="opt" value="1"></div></div><div class="field"><label for="oq">คำถาม</label><textarea class="input" id="oq" rows="2"></textarea></div><div id="oopts"></div><div class="ex-row"><button type="button" class="btn btn-ghost btn-sm" id="obank">${ic('layers')}เลือกจากคลังคำถาม (${pool().length})</button><span class="grow"></span><button type="button" class="btn btn-primary btn-sm" id="oadd">${ic('plus')}เพิ่มข้อนี้</button></div><div id="obk"></div>`,
          ai: () => `<h4>${ic('sparkles')}ให้ AI ช่วยออกข้อสอบจากสไลด์</h4><p class="small muted-text">แนบไฟล์สไลด์ ใส่ลิงก์ หรือวางข้อความ ระบบจะเตรียมคำสั่งให้คัดลอกไปใช้กับ AI เช่น Claude หรือ ChatGPT แล้วนำผลลัพธ์กลับมาวางที่แท็บ "วางข้อสอบพร้อมเฉลย" (เว็บนี้ไม่ส่งข้อมูลไปยัง AI เอง ไฟล์อ่านในเครื่องนี้เท่านั้น)</p><div class="row-2"><div class="field"><label for="af">แนบไฟล์สไลด์หรือเอกสาร</label><input class="input" type="file" id="af" accept=".pptx,.pdf,.docx,.txt,.md"><div class="help" id="afh">รองรับ PowerPoint (.pptx), Word (.docx), PDF และไฟล์ข้อความ</div></div><div class="field"><label for="ak">ลิงก์สไลด์ (ถ้ามี)</label><input class="input" type="url" id="ak" placeholder="เช่น ลิงก์ Google Slides ที่เปิดให้ทุกคนดูได้"><div class="help">AI บางตัวเปิดลิงก์ได้ ถ้าเปิดไม่ได้ให้ดาวน์โหลดเป็น .pptx หรือ PDF แล้วแนบแทน</div></div></div><div class="row-2"><div class="field"><label for="an">จำนวนข้อ</label><input class="input mono" type="number" min="1" max="50" id="an" value="${Math.min(50, +q$('#nq').value || 10)}"></div><div class="field"><label for="al">ระดับความยาก</label><select class="input" id="al"><option>ปานกลาง</option><option>ง่าย</option><option>ยาก</option><option>ผสมทุกระดับ</option></select></div></div><div class="field"><label for="ax">เนื้อหาจากสไลด์</label><textarea class="input" id="ax" rows="7" placeholder="แนบไฟล์ .pptx/.docx ระบบจะดึงข้อความมาใส่ให้ หรือคัดลอกข้อความจากสไลด์มาวางเอง"></textarea></div><div class="ex-row"><span class="small muted-text" id="ast"></span><span class="grow"></span><button type="button" class="btn btn-ghost btn-sm" id="acp">${ic('copy')}คัดลอกคำสั่งไปใช้กับ AI เอง</button><button type="button" class="btn btn-primary btn-sm" id="agen">${ic('sparkles')}ให้ AI ออกข้อสอบเลย</button></div>`,
        };
        const drawOneOpts = () => { const ty = q$('#oty').value; const box = q$('#oopts');
          if (ty === 'short') { box.innerHTML = `<div class="field"><label for="oans">คำตอบที่ถูก (หลายแบบคั่นด้วย |)</label><input class="input" id="oans"></div>`; return; }
          const opts = ty === 'tf' ? ['ถูก', 'ผิด'] : ['', '', '', ''];
          box.innerHTML = `<label class="lbl">ตัวเลือก (ติ๊กข้อที่ถูก)</label>${opts.map((o, i) => `<div class="ex-opt"><input type="${ty === 'multi' ? 'checkbox' : 'radio'}" name="ocor" data-i="${i}" aria-label="ตัวเลือก ${TH_OPT[i]} ถูก"><span class="k">${TH_OPT[i]}.</span><input class="input input-sm" data-o="${i}" value="${esc(o)}" ${ty === 'tf' ? 'readonly' : ''} placeholder="ตัวเลือก ${TH_OPT[i]}"></div>`).join('')}`; };
        const drawPane = () => { if (locked) return; el.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); const pane = q$('#pane'); pane.innerHTML = panes[tab]();
          if (tab === 'paste') {
            q$('#pchk').onclick = () => { parsed = parseExamText(q$('#px').value, Math.max(0, +q$('#pp').value || 1)); const good = parsed.filter(p => !p.err).length;
              q$('#pv').innerHTML = parsed.length ? `<div class="table-wrap ex-pv"><table class="tbl"><thead><tr><th>#</th><th>คำถาม</th><th>ประเภท</th><th>เฉลย</th><th>ผล</th></tr></thead><tbody>${parsed.map((p, i) => `<tr><td class="mono">${i + 1}</td><td class="wrap">${esc(p.q)}</td><td class="small">${QTYPE[p.type]}</td><td class="small">${esc(p.err ? '–' : ansTxt(p))}</td><td>${p.err ? `<span class="badge b-bad">${p.err}</span>` : '<span class="badge b-ok">พร้อม</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small error-text">ไม่พบข้อสอบในข้อความ</p>';
              q$('#padd').disabled = !good; q$('#padd').lastChild.textContent = good ? `เพิ่ม ${good} ข้อเข้าชุด` : 'เพิ่มเข้าชุด'; };
            q$('#padd').onclick = () => { const ok = parsed.filter(p => !p.err); items.push(...ok.map(({ err, ...p }) => p)); parsed = []; q$('#px').value = ''; q$('#pv').innerHTML = ''; q$('#padd').disabled = true; recalc(); toast(`เพิ่ม ${ok.length} ข้อเข้าชุดแล้ว`); };
          } else if (tab === 'one') {
            q$('#oty').onchange = drawOneOpts; drawOneOpts();
            q$('#oadd').onclick = () => { const ty = q$('#oty').value, qt = q$('#oq').value.trim(), pt = Math.max(0, +q$('#opt').value || 1); const err = (m) => { q$('#err').textContent = m; };
              if (!qt) return err('กรุณาพิมพ์คำถาม'); let options = [], answer;
              if (ty === 'short') { answer = (q$('#oans').value || '').trim(); if (!answer) return err('กรุณาใส่คำตอบที่ถูก'); }
              else { const rows = [...el.querySelectorAll('[data-o]')].map(x => x.value.trim()); const cor = [...el.querySelectorAll('[name="ocor"]:checked')].map(x => +x.dataset.i);
                const keep = rows.map((t, i) => ({ t, i })).filter(o => o.t); if (keep.length < 2) return err('ต้องมีตัวเลือกอย่างน้อย 2 ข้อ'); if (!cor.length || cor.some(i => !rows[i])) return err('กรุณาติ๊กข้อที่ถูก');
                options = keep.map(o => o.t); const ans = cor.map(i => rows[i]); answer = ty === 'multi' ? ans : ans[0]; }
              err(''); items.push({ id: uid('qb'), type: ty, q: qt, options, answer, points: pt, isNew: true }); q$('#oq').value = ''; drawOneOpts(); recalc(); toast('เพิ่มข้อสอบแล้ว'); q$('#oq').focus(); };
            q$('#obank').onclick = () => { const have = new Set(items.map(q => q.from || q.id)); const qs = pool();
              q$('#obk').innerHTML = `<div class="table-wrap ex-pv"><table class="tbl"><thead><tr><th></th><th>คำถาม</th><th>หัวข้อ</th><th class="num">คะแนน</th></tr></thead><tbody>${qs.map(q => `<tr><td><input type="checkbox" data-bq="${q.id}" ${have.has(q.id) ? 'checked disabled' : ''} aria-label="เลือกข้อนี้"></td><td class="wrap">${esc(q.q)}</td><td class="small">${esc(q.topic || '–')}</td><td class="num mono">${q.points}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">คลังคำถามยังว่าง</td></tr>'}</tbody></table></div><div class="ex-row"><span class="grow"></span><button type="button" class="btn btn-primary btn-sm" id="bkadd">เพิ่มข้อที่เลือก</button></div>`;
              q$('#bkadd').onclick = () => { const ids = [...el.querySelectorAll('[data-bq]:checked:not(:disabled)')].map(x => x.dataset.bq); ids.forEach(id => { const q = pool().find(x => x.id === id); if (q) items.push(F ? { ...JSON.parse(JSON.stringify(q)), id: uid('q'), from: q.id, isNew: true } : { ...q, isNew: false }); }); q$('#obk').innerHTML = ''; recalc(); toast(`เพิ่มจากคลัง ${ids.length} ข้อ`); }; };
          } else {
            let pdfName = '', pdfFile = null;
            q$('#af').onchange = async () => { const f = q$('#af').files[0]; if (!f) return; const h = q$('#afh'); pdfName = ''; pdfFile = null;
              try { const ext = f.name.split('.').pop().toLowerCase();
                if (ext === 'pdf') { pdfName = f.name; pdfFile = f; h.innerHTML = `<b>${esc(f.name)}</b> · กด "ให้ AI ออกข้อสอบเลย" ระบบจะส่ง PDF ให้ AI อ่านเอง ถ้าคัดลอกคำสั่งไปใช้เอง ให้แนบไฟล์นี้ใน AI ด้วย`; return; }
                h.textContent = 'กำลังอ่านไฟล์…'; const txt = ext === 'pptx' || ext === 'docx' ? await officeText(f, ext) : (await f.text()).slice(0, 60000);
                if (!txt.trim()) { h.textContent = 'ไม่พบข้อความในไฟล์ (สไลด์อาจเป็นรูปภาพ) ลองแนบเป็น PDF ใน AI แทน'; return; }
                q$('#ax').value = txt; h.innerHTML = `<b>${esc(f.name)}</b> · ดึงข้อความได้ ${txt.length.toLocaleString()} ตัวอักษร ตรวจและแก้ได้ในช่องด้านล่าง`; }
              catch (e) { h.textContent = 'อ่านไฟล์ไม่ได้ ลองบันทึกเป็น .pptx ใหม่ หรือแนบเป็น PDF ใน AI แทน'; } };
            q$('#agen').onclick = async () => { const st = q$('#ast'); const btn = q$('#agen');
              const cl = window.SC.cloud; if (!cl || !cl.getC || !cl.getC()) { q$('#err').textContent = 'การให้ AI ออกข้อสอบในเว็บต้องเข้าสู่ระบบคลาวด์ที่หน้าตั้งค่าก่อน ระหว่างนี้ใช้ปุ่มคัดลอกคำสั่งไปใช้กับ AI เองได้'; return; }
              const text = q$('#ax').value.trim(), link = q$('#ak').value.trim();
              if (!text && !link && !pdfFile) { q$('#err').textContent = 'กรุณาแนบไฟล์ ใส่ลิงก์ หรือวางเนื้อหาจากสไลด์ก่อน'; return; }
              if (pdfFile && pdfFile.size > 20 * 1024 * 1024) { q$('#err').textContent = 'ไฟล์ PDF ใหญ่เกิน 20 MB'; return; }
              q$('#err').textContent = ''; btn.disabled = true; st.textContent = 'AI กำลังออกข้อสอบ อาจใช้เวลา 1–2 นาที…';
              try { const a = as.find(x => x.id === q$('#as').value);
                const pdf = pdfFile ? await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(pdfFile); }) : '';
                const out = await cl.genExam({ n: Math.max(1, +q$('#an').value || 10), level: q$('#al').value, topic: F ? q$('#ti').value : a ? a.title : '', course: c ? `${c.code} ${c.name}` : '', text, link, pdf: pdf || undefined, pdfName: pdfName || undefined });
                tab = 'paste'; drawPane(); q$('#px').value = out.text; q$('#pchk').click();
                toast(out.truncated ? 'AI ตอบยาวเกินจนถูกตัด ตรวจข้อท้าย ๆ ก่อนเพิ่ม' : 'AI ออกข้อสอบแล้ว ตรวจตัวอย่างแล้วกดเพิ่มเข้าชุด'); }
              catch (e) { st.textContent = ''; btn.disabled = false; q$('#err').textContent = e.status === 404 ? 'ยังไม่ได้ติดตั้งฟังก์ชัน AI บน Supabase (gen-exam) ใช้ปุ่มคัดลอกคำสั่งไปก่อนได้' : (e.message || 'ให้ AI ออกข้อสอบไม่สำเร็จ'); } };
            q$('#acp').onclick = async () => { const link = q$('#ak').value.trim(); let src = q$('#ax').value.trim();
              if (!src && !link && !pdfName) { q$('#err').textContent = 'กรุณาแนบไฟล์ ใส่ลิงก์ หรือวางเนื้อหาจากสไลด์ก่อน'; return; } q$('#err').textContent = '';
              src = [src, pdfName ? `(เนื้อหาอยู่ในไฟล์ที่แนบ: ${pdfName})` : '', link ? `(สไลด์ออนไลน์: ${link})` : ''].filter(Boolean).join('\n\n');
              const a = as.find(x => x.id === q$('#as').value);
              const prompt = `ช่วยออกข้อสอบปรนัยภาษาไทย ${Math.max(1, +q$('#an').value || 10)} ข้อ ระดับความยาก${q$('#al').value} จากเนื้อหาด้านล่าง${a ? ` สำหรับ "${a.title}" รายวิชา ${c.code} ${c.name}` : ''}\nตอบเป็นข้อความล้วนตามรูปแบบนี้เท่านั้น ไม่ต้องมีคำอธิบายอื่น เว้นหนึ่งบรรทัดระหว่างข้อ:\n1. คำถาม\nก. ตัวเลือก\nข. ตัวเลือก\nค. ตัวเลือก\nง. ตัวเลือก\nเฉลย: ข\n\n(ถ้าเป็นข้อถูก/ผิด ให้ใช้ตัวเลือก ก. ถูก และ ข. ผิด)\n\nเนื้อหา:\n${src}`;
              try { await navigator.clipboard.writeText(prompt); toast(`คัดลอกคำสั่งแล้ว${pdfName ? ' อย่าลืมแนบไฟล์ ' + pdfName + ' ใน AI ด้วย' : ''} นำไปวางใน AI แล้วนำผลกลับมาวางที่แท็บแรก`); } catch (e) { q$('#ax').value = prompt; q$('#ax').select(); toast('คัดลอกอัตโนมัติไม่ได้ เลือกข้อความในช่องแล้วกด Ctrl+C'); }
              tab = 'paste'; setTimeout(drawPane, 1200); };
          } };
        el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; drawPane(); });
        drawPane(); recalc();
        q$('#ok').onclick = () => { const err = (m) => { q$('#err').textContent = m; q$('#err').scrollIntoView({ block: 'nearest' }); };
          if (F) { const title = q$('#ti').value.trim(); if (!title) return err('กรุณากรอกชื่อแบบทดสอบ'); const st = q$('#st').value;
            if (!items.length && st !== 'draft') return err('ยังไม่มีข้อสอบในชุด บันทึกเป็นฉบับร่างได้ หรือเพิ่มข้อสอบก่อน');
            const timing = q$('#tm').value; const secPerQ = Math.max(5, +q$('#ps').value || 60); const mins = timing === 'perq' ? Math.max(1, Math.ceil(items.length * secPerQ / 60)) : Math.max(1, +q$('#mi').value || 30);
            if (!locked) { F.questions = items.map(({ isNew: n, err: e, from: fr, topic: tp, ...q }) => ({ ...q, required: q.required ?? true }));
              const gb = bank('_quiz'); const seen = new Set(Object.values(D().qbank || {}).flat().map(q => q.id));
              items.forEach(({ isNew: n, err: e, from: fr, ...q }) => { if (!fr && !seen.has(q.id)) gb.push({ ...q, topic: q.topic || title }); }); }
            Object.assign(F, { title, desc: q$('#ds').value.trim(), fullScore: W() || null, targetN: N() || null, eqPoints: q$('#eq').checked, timing, minutes: mins, secPerQ, status: st, open: st === 'open', reveal: q$('#rv').value, shuffleQ: q$('#sq').checked, shuffleOpt: q$('#so').checked, shuffle: q$('#sq').checked || q$('#so').checked });
            if (!D().forms.includes(F)) D().forms.unshift(F); save(); close(); toast(st === 'open' ? 'บันทึกแล้ว เปิดรับคำตอบอยู่' : 'บันทึกแล้ว แบบทดสอบอยู่ในคลังข้อสอบ'); done(F); return; }
          const aid = q$('#as').value; const a = as.find(x => x.id === aid); if (!a) return err('กรุณาเลือกหัวข้อการประเมิน');
          if (!items.length && q$('#st').value !== 'draft') return err('ยังไม่มีข้อสอบในชุด บันทึกเป็นฉบับร่างได้ หรือเพิ่มข้อสอบก่อน');
          const timing = q$('#tm').value; const secPerQ = Math.max(5, +q$('#ps').value || 60); const mins = timing === 'perq' ? Math.max(1, Math.ceil(items.length * secPerQ / 60)) : Math.max(1, +q$('#mi').value || 30); const w = W(); if (!w) return err('กรุณากรอกสัดส่วนคะแนน');
          if (w !== +a.max) { const has = Object.values(D().scores[a.id] || {}).some(v => v != null); if (has && !window.confirm(`หัวข้อ "${a.title}" มีคะแนนในสมุดคะแนนแล้ว (เต็ม ${a.max}) ต้องการเปลี่ยนคะแนนเต็มเป็น ${w} หรือไม่ คะแนนเดิมจะไม่ถูกแปลงให้อัตโนมัติ`)) return; a.max = w; }
          if (!locked) { items.forEach(q => { const { isNew: n, ...clean } = q; const ex0 = qById(c.id, q.id); if (ex0) ex0.points = q.points; else bank(c.id).push({ ...clean, topic: clean.topic || a.title }); }); }
          Object.assign(ex, { targetN: N() || null, eqPoints: q$('#eq').checked, title: a.title, assignId: aid, desc: q$('#ds').value.trim(), timing, minutes: mins, secPerQ, status: q$('#st').value, reveal: q$('#rv').value, shuffleQ: q$('#sq').checked, shuffleOpt: q$('#so').checked, shuffle: q$('#sq').checked || q$('#so').checked, ...(locked ? {} : { qids: items.map(q => q.id) }) });
          if (isNew) D().exams.push(ex); save(); close(); toast(host && !launched(ex) ? 'บันทึกแล้ว ข้อสอบอยู่ในคลังข้อสอบ' : 'บันทึกข้อสอบแล้ว'); done(ex); };
      } });
  }

  function bankView(body, c) {
    let topic = '';
    const draw = () => {
      const qs = bank(c.id).filter(q => !topic || q.topic === topic); const topics = [...new Set(bank(c.id).map(q => q.topic).filter(Boolean))];
      const used = (id) => c.id === '_quiz' ? D().forms.filter(f => f.quiz && f.questions.some(q => q.id === id)).length : examsOf(c.id).filter(ex => ex.qids.includes(id)).length;
      body.innerHTML = `<section class="card"><div class="toolbar"><select class="input" id="tp" style="max-width:220px"><option value="">ทุกหัวข้อ (${bank(c.id).length})</option>${topics.map(t => `<option ${t === topic ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><div class="grow"></div><button class="btn btn-ghost btn-sm" id="exp">${ic('download')}ส่งออก</button><button class="btn btn-ghost btn-sm" id="paste">${ic('upload')}วางคำถามหลายข้อ</button><button class="btn btn-primary btn-sm" id="add">${ic('plus')}เพิ่มคำถาม</button></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>#</th><th>คำถาม</th><th>หัวข้อ</th><th>ประเภท</th><th>เฉลย</th><th class="num">คะแนน</th><th class="num">ใช้ใน</th><th class="num">จัดการ</th></tr></thead><tbody>${qs.map((q, i) => `<tr><td class="mono muted-text">${i + 1}</td><td class="wrap">${esc(q.q)}</td><td class="small">${esc(q.topic || '–')}</td><td><span class="badge b-grey">${QTYPE[q.type]}</span></td><td class="small">${esc([].concat(q.answer).join(', '))}</td><td class="num mono">${q.points}</td><td class="num small">${used(q.id)} ชุด</td><td class="actions-cell"><button class="icon-btn" data-e="${q.id}" title="แก้ไข">${ic('edit')}</button><button class="icon-btn" data-c="${q.id}" title="ทำสำเนา">${ic('copy')}</button><button class="icon-btn" data-d="${q.id}" title="ลบ">${ic('trash')}</button></td></tr>`).join('') || '<tr><td colspan="8" class="empty">ยังไม่มีคำถาม</td></tr>'}</tbody></table></div></section>`;
      $('#tp', body).onchange = (e) => { topic = e.target.value; draw(); };
      $('#add', body).onclick = () => qForm(c, null, draw);
      $('#paste', body).onclick = () => pasteQs(c, draw);
      $('#exp', body).onclick = () => exportRows(`${c.code}-question-bank`, [['หัวข้อ', 'ประเภท', 'คำถาม', 'ตัวเลือก', 'เฉลย', 'คะแนน'], ...bank(c.id).map(q => [q.topic || '', QTYPE[q.type], q.q, (q.options || []).join(' | '), [].concat(q.answer).join(' | '), q.points])], 'xls');
      $$('[data-e]', body).forEach(x => x.onclick = () => qForm(c, qById(c.id, x.dataset.e), draw));
      $$('[data-c]', body).forEach(x => x.onclick = () => { const q = qById(c.id, x.dataset.c); bank(c.id).push({ ...JSON.parse(JSON.stringify(q)), id: uid('qb') }); save(); draw(); toast('ทำสำเนาแล้ว'); });
      $$('[data-d]', body).forEach(x => x.onclick = async () => { const n = used(x.dataset.d); if (n) { toast(`คำถามนี้ใช้อยู่ใน ${n} ชุดข้อสอบ นำออกจากชุดก่อน`, 'err'); return; } if (await confirmBox('ลบคำถาม', 'ต้องการลบคำถามนี้ออกจากคลังหรือไม่', 'ลบ')) { D().qbank[c.id] = bank(c.id).filter(q => q.id !== x.dataset.d); save(); draw(); } });
    };
    draw();
  }

  function qForm(c, q, done) {
    const isNew = !q; q = q || { id: uid('qb'), type: 'single', q: '', options: ['', '', '', ''], answer: '', points: 1, topic: '' };
    modal({ title: isNew ? 'เพิ่มคำถาม' : 'แก้ไขคำถาม', wide: true, body: `<div class="row-2"><div class="field"><label>ประเภท</label><select class="input" id="ty">${Object.entries(QTYPE).map(([k, t]) => `<option value="${k}" ${q.type === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div class="row-2"><div class="field"><label>หัวข้อ/บท</label><input class="input" id="tp" value="${esc(q.topic || '')}"></div><div class="field"><label>คะแนน</label><input class="input" type="number" min="0" step="0.5" id="pt" value="${q.points}"></div></div></div><div class="field"><label>คำถาม</label><textarea class="input" id="qq">${esc(q.q)}</textarea></div><div id="optBox"></div><div class="error-text" id="err"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก</button>`,
      onMount: (el, close) => {
        const drawOpts = () => { const ty = $('#ty', el).value;
          if (ty === 'short') $('#optBox', el).innerHTML = `<div class="field"><label>คำตอบที่ถูก (ถ้ามีหลายแบบ คั่นด้วย |)</label><input class="input" id="ans" value="${esc(q.type === 'short' ? q.answer : '')}"><div class="help">ไม่สนตัวพิมพ์เล็กใหญ่และช่องว่างซ้ำ</div></div>`;
          else { const opts = ty === 'tf' ? ['ถูก', 'ผิด'] : (q.type === 'tf' || !q.options ? ['', '', '', ''] : q.options); const ans = [].concat(q.answer);
            $('#optBox', el).innerHTML = `<label style="font-weight:500;color:var(--navy-700);font-size:13.5px">ตัวเลือก (ติ๊กข้อที่ถูก)</label>${opts.map((o, i) => `<div class="row mt-s"><input type="${ty === 'multi' ? 'checkbox' : 'radio'}" name="cor" data-i="${i}" ${o && ans.includes(o) ? 'checked' : ''} aria-label="ข้อที่ถูก"><input class="input grow" data-o="${i}" value="${esc(o)}" ${ty === 'tf' ? 'readonly' : ''} placeholder="ตัวเลือก ${i + 1}"></div>`).join('')}${ty === 'tf' ? '' : `<button class="btn btn-ghost btn-sm mt-s" id="addO">${ic('plus')}เพิ่มตัวเลือก</button>`}`;
            if ($('#addO', el)) $('#addO', el).onclick = () => { q.options = $$('[data-o]', el).map(x => x.value).concat(''); q.type = ty; drawOpts(); }; } };
        $('#ty', el).onchange = () => { q.options = $$('[data-o]', el).map(x => x.value); drawOpts(); }; drawOpts();
        $('#ok', el).onclick = () => { const ty = $('#ty', el).value; const text = $('#qq', el).value.trim(); if (!text) { $('#err', el).textContent = 'กรุณากรอกคำถาม'; return; } let options, answer;
          if (ty === 'short') { answer = $('#ans', el).value.trim(); if (!answer) { $('#err', el).textContent = 'กรุณากรอกคำตอบที่ถูก'; return; } }
          else { const raw = $$('[data-o]', el).map((x, i) => ({ v: x.value.trim(), ok: $(`[data-i="${i}"]`, el).checked })).filter(o => o.v); options = raw.map(o => o.v); const cor = raw.filter(o => o.ok).map(o => o.v);
            if (options.length < 2) { $('#err', el).textContent = 'ต้องมีตัวเลือกอย่างน้อย 2 ข้อ'; return; } if (!cor.length) { $('#err', el).textContent = 'กรุณาเลือกข้อที่ถูก'; return; } if (new Set(options).size !== options.length) { $('#err', el).textContent = 'มีตัวเลือกซ้ำกัน'; return; } answer = ty === 'multi' ? cor : cor[0]; }
          Object.assign(q, { type: ty, q: text, options, answer, points: Math.max(0, +$('#pt', el).value || 0), topic: $('#tp', el).value.trim() }); if (ty === 'short') delete q.options;
          if (isNew) bank(c.id).push(q); save(); close(); toast('บันทึกคำถามแล้ว'); done(); };
      } });
  }

  function pasteQs(c, done) {
    modal({ title: 'วางคำถามหลายข้อ', wide: true, body: `<p class="small muted-text mb">บรรทัดแรกคือคำถาม ตามด้วยตัวเลือกที่ขึ้นต้นด้วย - และใส่ * หน้าข้อที่ถูก (ถูกหลายข้อได้) เว้นบรรทัดว่างระหว่างข้อ</p><div class="row-2"><div class="field"><label>หัวข้อ/บท</label><input class="input" id="tp" placeholder="เช่น บทที่ 6"></div><div class="field"><label>คะแนนต่อข้อ</label><input class="input" type="number" id="pt" value="1" min="0"></div></div><textarea class="input" id="t" style="min-height:170px">การสื่อสารแบบใดไหลจากผู้บริหารลงสู่พนักงาน\n*- การสื่อสารจากบนลงล่าง\n- การสื่อสารจากล่างขึ้นบน\n- การสื่อสารแนวนอน</textarea><div id="pv" class="mt"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-ghost" id="chk">ตรวจตัวอย่าง</button><button class="btn btn-primary" id="ok" disabled>เพิ่มเข้าคลัง</button>`,
      onMount: (el, close) => { let parsed = [];
        $('#chk', el).onclick = () => { parsed = $('#t', el).value.trim().split(/\n\s*\n/).map(b => { const L = b.split('\n').map(s => s.trim()).filter(Boolean); const opts = L.slice(1).map(l => ({ ok: l.startsWith('*'), t: l.replace(/^\*?\s*-\s*/, '') })); const cor = opts.filter(o => o.ok).map(o => o.t);
          return { q: L[0], options: opts.map(o => o.t), answer: cor.length > 1 ? cor : cor[0], type: cor.length > 1 ? 'multi' : 'single', err: opts.length < 2 ? 'ตัวเลือกน้อยกว่า 2' : !cor.length ? 'ไม่มีเฉลย' : '' }; });
          $('#pv', el).innerHTML = `<table class="tbl"><thead><tr><th>คำถาม</th><th>ตัวเลือก</th><th>เฉลย</th><th>ผล</th></tr></thead><tbody>${parsed.map(p => `<tr><td class="wrap">${esc(p.q)}</td><td class="small wrap">${p.options.map(esc).join(' / ')}</td><td class="small">${esc([].concat(p.answer || '–').join(', '))}</td><td>${p.err ? `<span class="badge b-bad">${p.err}</span>` : '<span class="badge b-ok">พร้อม</span>'}</td></tr>`).join('')}</tbody></table>`; $('#ok', el).disabled = !parsed.some(p => !p.err); };
        $('#ok', el).onclick = () => { const ok = parsed.filter(p => !p.err); const tp = $('#tp', el).value.trim(); const pt = +$('#pt', el).value || 1; ok.forEach(p => bank(c.id).push({ id: uid('qb'), type: p.type, q: p.q, options: p.options, answer: p.answer, points: pt, topic: tp })); save(); close(); done(); toast(`เพิ่ม ${ok.length} ข้อเข้าคลัง`); }; } });
  }


  /* วิเคราะห์รายข้อ: ใช้ร่วมกันทั้งข้อสอบในรายวิชาและแบบทดสอบทั่วไป */
  function itemAnalysis(qs, answersList) {
    const n = answersList.length; if (!n || !qs.length) return '';
    const rows = qs.map((q, i) => { let ok = 0; const wrong = {}; answersList.forEach(ans => { const a = ans[q.id]; if (gradeAnswer({ ...q, points: 1 }, a)) ok++; else { const k = a == null || a === '' || (Array.isArray(a) && !a.length) ? '(ไม่ได้ตอบ)' : [].concat(a).join(', '); wrong[k] = (wrong[k] || 0) + 1; } });
      const p = Math.round(ok / n * 100); const top = Object.entries(wrong).sort((x, y) => y[1] - x[1])[0];
      const lv = p >= 80 ? ['ง่าย', 'b-ok'] : p >= 40 ? ['ปานกลาง', 'b-blue'] : ['ยาก', 'b-bad'];
      return `<tr><td class="mono muted-text">${i + 1}</td><td class="wrap">${esc(q.q)}<div class="small muted-text">เฉลย: ${esc([].concat(q.answer).join(', '))}</div></td><td class="xa-bar"><div class="flex"><div class="progress"><i style="width:${p}%"></i></div><b class="mono">${p}%</b></div><div class="small muted-text">${ok}/${n} คน</div></td><td><span class="badge ${lv[1]}">${lv[0]}</span></td><td class="small">${top ? `${esc(top[0])} <span class="muted-text">(${top[1]} คน)</span>` : '–'}</td></tr>`; });
    const hard = qs.filter(q => answersList.filter(ans => gradeAnswer({ ...q, points: 1 }, ans[q.id])).length / n < 0.4).length;
    return `<section class="card mt"><div class="card-head">${ic('chart')}<h3>วิเคราะห์รายข้อ</h3><span class="small muted-text" style="margin-left:auto">${hard ? `ข้อที่ตอบถูกไม่ถึง 40% มี <b class="warn-text">${hard}</b> ข้อ ควรทบทวนเนื้อหาหรือตรวจเฉลย` : 'ทุกข้อมีผู้ตอบถูกตั้งแต่ 40% ขึ้นไป'}</span></div><div class="table-wrap"><table class="tbl xa-tbl"><thead><tr><th>ข้อ</th><th>คำถาม</th><th>ตอบถูก</th><th>ความยาก</th><th>คำตอบผิดที่พบบ่อย</th></tr></thead><tbody>${rows.join('')}</tbody></table></div></section>`;
  }

  function roomsView(body, c, eid) {
    const xs = examsOf(c.id).filter(launched); if (!xs.length) { body.innerHTML = `<div class="card empty">${ic('award')}<p>ยังไม่มีข้อสอบที่เปิดสอบ</p><p class="small muted-text">เปิดห้องสอบได้จากแถบคลังข้อสอบ แล้วผลสอบจะแสดงที่นี่</p><a class="btn btn-primary btn-sm mt-s" href="#/course/${c.id}/exams?sub=sets">ไปที่คลังข้อสอบ</a></div>`; return; }
    let ex = xs.find(x => x.id === eid) || xs.find(x => x.attempts.length) || xs[0];
    const draw = () => {
      const a = D().assignments.find(x => x.id === ex.assignId); const tot = examTotal(ex); const st = examStatus(ex);
      const studs = courseStudents(c.id); const byId = Object.fromEntries(ex.attempts.map(t => [t.sid, t]));
      const done = ex.attempts.length; const avg = done ? ex.attempts.reduce((s, t) => s + t.raw, 0) / done : 0; const flagged = ex.attempts.filter(t => t.flags.length).length;
      const unconf = ex.attempts.filter(t => !t.confirmed || (a && D().scores[a.id]?.[t.sid] !== scaled(ex, t.raw))).length;
      body.innerHTML = `<section class="card mb"><div class="toolbar"><select class="input" id="exSel" style="max-width:360px">${xs.map(x => `<option value="${x.id}" ${x === ex ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select><span class="badge ${st[1]}">${st[0]}</span>${ex.status === 'open' ? `<button class="btn btn-soft btn-sm" id="rClose">ปิดห้องสอบ</button><button class="icon-btn" id="rQr" title="QR เข้าห้องสอบ">${ic('qr')}</button>` : `<button class="btn btn-ghost btn-sm" id="rOpen">${ic('qr')}เปิดห้องสอบอีกครั้ง</button>`}<div class="grow"></div><button class="btn btn-ghost btn-sm" id="exp">${ic('download')}ส่งออกผลสอบ</button><button class="btn btn-primary btn-sm" id="conf" ${unconf && a ? '' : 'disabled'}>${ic('check')}ยืนยันคะแนนเข้าสมุดคะแนน${unconf ? ` (${unconf})` : ''}</button></div>
      <div class="toolbar small muted-text" style="gap:18px;border-bottom:0"><span>ส่งแล้ว <b style="color:var(--ink)">${done}/${studs.length}</b></span><span>คะแนนเฉลี่ย <b style="color:var(--ink)">${avg.toFixed(2)}/${tot}</b></span><span>มีเหตุผิดปกติ <b style="color:${flagged ? 'var(--warn)' : 'var(--navy-800)'}">${flagged}</b></span><span>${a ? `แปลงเป็นคะแนนหัวข้อ “${esc(a.title)}” เต็ม ${a.max}` : '<span style="color:var(--bad)">ยังไม่ผูกหัวข้อการประเมิน</span>'}</span></div></section>
      <section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>รหัสนักศึกษา</th><th>ชื่อ–นามสกุล</th><th>เหตุผิดปกติ</th><th>ส่งเมื่อ</th><th class="num">คะแนนดิบ</th><th class="num">คะแนนตามหัวข้อ</th><th>สถานะ</th><th class="num">จัดการ</th></tr></thead><tbody>${studs.map(s => { const t = byId[s.id]; if (!t) return `<tr><td class="mono">${s.id}</td><td>${esc(s.name)}</td><td>–</td><td class="muted-text">ยังไม่สอบ</td><td class="num">–</td><td class="num">–</td><td><span class="badge b-grey">ยังไม่สอบ</span></td><td></td></tr>`;
        const inBook = a && D().scores[a.id]?.[s.id] === scaled(ex, t.raw);
        return `<tr><td class="mono">${s.id}</td><td>${esc(s.name)}</td><td>${t.flags.length ? t.flags.map(f => `<span class="badge b-warn">${esc(f)}</span>`).join(' ') : '<span class="muted-text">–</span>'}</td><td class="small mono">${fmtDT(t.at)}</td><td class="num mono">${t.raw}/${tot}</td><td class="num mono"><b>${scaled(ex, t.raw)}</b></td><td>${inBook ? '<span class="badge b-ok">อยู่ในสมุดคะแนน</span>' : '<span class="badge b-blue">รอยืนยัน</span>'}</td><td class="actions-cell"><button class="btn btn-ghost btn-sm" data-v="${s.id}">ดูคำตอบ</button><button class="icon-btn" data-r="${s.id}" title="ให้สอบใหม่">${ic('trash')}</button></td></tr>`; }).join('')}</tbody></table></div></section>` + itemAnalysis(ex.qids.map(id => qById(c.id, id)).filter(Boolean), ex.attempts.map(t => t.answers || {}));
      $('#exSel', body).onchange = (e) => { ex = xs.find(x => x.id === e.target.value); draw(); };
      if ($('#rClose', body)) $('#rClose', body).onclick = () => { ex.status = 'closed'; ex.close = ex.close && ex.close < nowLocal() ? ex.close : nowLocal(); save(); draw(); toast('ปิดห้องสอบแล้ว'); };
      if ($('#rQr', body)) $('#rQr', body).onclick = () => qrModal(ex.title, `${c.code} กลุ่ม ${c.section} · ${ex.timing === 'none' ? 'ไม่จำกัดเวลา' : ex.timing === 'perq' ? `ข้อละ ${ex.secPerQ || 60} วินาที` : ex.minutes + ' นาที'}`, '#/x/' + ex.id);
      if ($('#rOpen', body)) $('#rOpen', body).onclick = () => openRoom(c, ex, draw);
      $('#exp', body).onclick = () => exportRows(`${c.code}-${ex.title}`, [['รหัสนักศึกษา', 'ชื่อ-นามสกุล', 'เริ่ม', 'ส่ง', 'คะแนนดิบ', 'คะแนนเต็ม', 'คะแนนตามหัวข้อ', 'เหตุผิดปกติ'], ...ex.attempts.map(t => [t.sid, sname(t.sid), fmtDT(t.start), fmtDT(t.at), t.raw, tot, scaled(ex, t.raw), t.flags.join('; ')])], 'xls');
      $('#conf', body).onclick = () => { const sc = D().scores[a.id] = D().scores[a.id] || {}; const pending = {}; ex.attempts.forEach(t => { const v = scaled(ex, t.raw); if (sc[t.sid] !== v) pending[t.sid] = v; });
        if (!Object.keys(pending).length) { ex.attempts.forEach(t => t.confirmed = true); save(); draw(); toast('คะแนนตรงกับสมุดคะแนนแล้ว'); return; }
        window.SC.reviewScores(c, a, sc, pending, 'ยืนยันจากห้องสอบ · ' + ex.title, () => { ex.attempts.forEach(t => t.confirmed = true); save(); draw(); }); };
      $$('[data-v]', body).forEach(x => x.onclick = () => attemptDetail(ex, byId[x.dataset.v]));
      $$('[data-r]', body).forEach(x => x.onclick = async () => { if (await confirmBox('ให้สอบใหม่', `ลบผลสอบของ ${esc(sname(x.dataset.r))} เพื่อให้เข้าสอบใหม่ได้ คะแนนในสมุดคะแนนจะไม่เปลี่ยนจนกว่าจะยืนยันใหม่`, 'ลบผลสอบ')) { ex.attempts = ex.attempts.filter(t => t.sid !== x.dataset.r); save(); draw(); } });
    };
    draw();
  }

  function attemptDetail(ex, t) {
    modal({ title: 'คำตอบของ ' + sname(t.sid), wide: true, body: `<p class="small muted-text mb">${t.sid} · เริ่ม ${fmtDT(t.start)} · ส่ง ${fmtDT(t.at)} · คะแนนดิบ ${t.raw}/${examTotal(ex)}${t.flags.length ? ' · ' + t.flags.map(esc).join(', ') : ''}</p>${ex.qids.map((id, i) => { const q = qById(ex.courseId, id); if (!q) return ''; const a = t.answers[id]; const p = gradeAnswer(q, a);
      return `<div class="card card-pad mb" style="border-left:4px solid ${p ? 'var(--ok)' : 'var(--bad)'}"><div class="flex" style="justify-content:space-between"><b>ข้อ ${i + 1}. ${esc(q.q)}</b><span class="badge ${p ? 'b-ok' : 'b-bad'}">${p}/${q.points}</span></div><p class="small mt-s">ตอบ: <b>${esc([].concat(a ?? '– ไม่ได้ตอบ –').join(', '))}</b></p><p class="small muted-text">เฉลย: ${esc([].concat(q.answer).join(', '))}</p></div>`; }).join('')}`, foot: '<button class="btn btn-primary" data-close>ปิด</button>' });
  }

  // หน้าสอบของนักศึกษา
  route('/x/:id', (root, { id }) => {
    const ex = D().exams.find(x => x.id === id); const c = ex && course(ex.courseId);
    runExam(root, ex, ex && { head: `${esc(c.code)} กลุ่ม ${esc(c.section)}`, idLabel: 'รหัสนักศึกษา', norm: (v) => v.replace(/\s/g, ''), check: (sid) => D().enroll[ex.courseId].includes(sid) ? '' : 'ไม่พบรหัสนี้ในรายวิชา',
      name: sname, q: (qid) => qById(ex.courseId, qid), total: () => examTotal(ex), push: (t) => ex.attempts.push(t), note: 'คะแนนจะเข้าสมุดคะแนนเมื่ออาจารย์ยืนยัน' });
  }, { public: true });

  /* ห้องสอบ (ใช้ร่วมกันระหว่างข้อสอบในรายวิชาและแบบทดสอบนอกรายวิชา) */
  function runExam(root, ex, A) {
    const frame = (sub, body) => `<div class="public"><div class="brand"><div class="brand-mark">SPU</div><div><div class="brand-name">SmartClass</div><div class="brand-sub">ห้องสอบออนไลน์</div></div></div><div class="public-card" style="width:min(720px,100%)"><div class="head"><h2>${esc(ex?.title || 'ไม่พบห้องสอบ')}</h2><p>${sub}</p></div><div class="body" id="pbody">${body}</div></div></div>`;
    if (!ex) { root.innerHTML = frame('', '<div class="empty">ลิงก์ไม่ถูกต้อง</div>'); return; }
    const sub = `${A.head} · ${ex.qids.length} ข้อ · ${A.total()} คะแนน · ${ex.timing === 'none' ? 'ไม่จำกัดเวลา' : ex.timing === 'perq' ? `ข้อละ ${ex.secPerQ || 60} วินาที` : ex.minutes + ' นาที'}`;
    const st = examStatus(ex);
    if (st[0] !== 'เปิดสอบ') { root.innerHTML = frame(sub, `<div class="empty">${ic(st[0] === 'รอเปิด' ? 'clock' : 'lock')}<h3>${st[0] === 'รอเปิด' ? 'ห้องสอบยังไม่เปิด' : 'ห้องสอบปิดแล้ว'}</h3>${ex.open ? `<p class="mt-s">${st[0] === 'รอเปิด' ? 'เปิด ' + fmtDT(ex.open) : 'ปิดเมื่อ ' + fmtDT(ex.close)}</p>` : ''}</div>`); return; }
    root.innerHTML = frame(sub, '');
    const body = $('#pbody');
    const s1 = () => { body.innerHTML = `<div class="steps"><i class="on"></i><i></i><i></i></div><form id="f" novalidate><div class="field"><label for="sid">${A.idLabel}</label><input class="input" id="sid" ${A.numeric === false ? 'autocomplete="name"' : 'inputmode="numeric"'} style="font-size:18px"><div class="error-text" id="err"></div></div><button class="btn btn-primary btn-lg" style="width:100%">ถัดไป ${ic('arrowRight')}</button></form>`;
      $('#f').onsubmit = (e) => { e.preventDefault(); const sid = A.norm($('#sid').value); const bad = A.check(sid); if (bad) { $('#err').textContent = bad; return; } const prev = ex.attempts.find(t => t.sid === sid);
        if (prev) { body.innerHTML = `<div class="success"><div class="ring">${ic('check')}</div><h3>คุณส่งข้อสอบนี้แล้ว</h3><p class="muted-text mt-s">${esc(A.name(sid))} · ${fmtDT(prev.at)}</p><p class="small muted-text">สอบได้คนละ 1 ครั้ง</p></div>`; return; }
        body.innerHTML = `<div class="steps"><i class="on"></i><i class="on"></i><i></i></div><div class="confirm-box"><div class="small muted-text mono">${sid}</div><div class="big">${esc(A.name(sid))}</div></div>${ex.desc ? `<div class="note mb" style="white-space:pre-wrap"><b>คำชี้แจง</b><br>${esc(ex.desc)}</div>` : ''}<div class="note mb">${ex.timing === 'none' ? 'ไม่จำกัดเวลา ทำได้จนกว่าอาจารย์ปิดห้องสอบ' : ex.timing === 'perq' ? `แสดงทีละข้อ มีเวลาข้อละ ${ex.secPerQ || 60} วินาที หมดเวลาจะไปข้อถัดไปอัตโนมัติ และย้อนกลับไม่ได้` : `มีเวลา ${ex.minutes} นาทีหลังกดเริ่ม ระบบจะส่งอัตโนมัติเมื่อหมดเวลา`} และระบบบันทึกการสลับไปหน้าอื่นระหว่างสอบ</div><div class="row"><button class="btn btn-ghost grow" id="no">ไม่ใช่ฉัน</button><button class="btn btn-primary grow" id="go">เริ่มทำข้อสอบ</button></div>`;
        $('#no').onclick = s1; $('#go').onclick = () => take(sid); }; };
    const finish = (sid, start, order, answers, switches, extra, auto) => { const raw = order.reduce((s, q) => s + gradeAnswer(q, answers[q.id]), 0); const flags = []; if (switches) flags.push(`สลับหน้าจอ ${switches} ครั้ง`); flags.push(...extra);
        A.push({ sid, start: start.toISOString(), at: new Date().toISOString(), answers, raw, flags, confirmed: false }); save();
        body.innerHTML = `<div class="success"><div class="ring">${ic('check')}</div><h3>${auto ? 'หมดเวลา ระบบส่งคำตอบแล้ว' : 'ส่งคำตอบเรียบร้อย'}</h3><p class="muted-text mt-s">${esc(A.name(sid))} · ${fmtDT(new Date().toISOString())}</p>${D().pub || ex.reveal === 'none' ? '<div class="note mt">ส่งคำตอบถึงอาจารย์แล้ว รออาจารย์ตรวจและยืนยันคะแนน</div>' : `<div class="timer-face" style="font-size:48px;padding:8px 0">${raw} / ${A.total()}</div>${ex.reveal === 'scoreAns' ? `<div class="ex-reveal">${order.map((q, i) => { const p = gradeAnswer(q, answers[q.id]); return `<div class="${p ? 'ok' : 'bad'}"><b>ข้อ ${i + 1}.</b> ${esc(q.q)}<br><span class="small">ตอบ: ${esc([].concat(answers[q.id] ?? '–').join(', '))} · เฉลย: <b>${esc([].concat(q.answer).join(', '))}</b></span></div>`; }).join('')}</div>` : ''}`}${A.note ? `<p class="small muted-text">${A.note}</p>` : ''}</div>`; };
    // จับเวลาต่อข้อ: แสดงทีละข้อ หมดเวลาไปข้อถัดไปอัตโนมัติ ย้อนกลับไม่ได้
    const takePerQ = (sid, start, order, closeT, qHtml) => {
      const sec = Math.max(5, +ex.secPerQ || 60); const answers = {}; let i = 0, qEnd = 0, switches = 0, timeouts = 0, done = false;
      const onVis = () => { if (document.hidden) switches++; }; document.addEventListener('visibilitychange', onVis);
      body.innerHTML = `<div class="flex mb" style="justify-content:space-between;position:sticky;top:0;background:var(--surface);padding:8px 0;z-index:2;border-bottom:1px solid var(--line-soft)"><span class="small muted-text">${esc(A.name(sid))} · <b id="qn"></b></span><span class="badge b-blue" id="tm" style="font-size:15px">--:--</span></div><div class="progress mb"><i id="qbar" style="width:100%"></i></div><form id="xf"><div id="qbox"></div><button class="btn btn-primary btn-lg" style="width:100%" id="nx"></button></form>`;
      const collect = () => { const q = order[i]; const fd = new FormData($('#xf')); let v = q.type === 'multi' ? fd.getAll(q.id) : (fd.get(q.id) ?? null); if (v === '') v = null; answers[q.id] = v; };
      const end = (auto) => { if (done) return; done = true; clearInterval(tick); document.removeEventListener('visibilitychange', onVis); order.forEach(q => { if (!(q.id in answers)) answers[q.id] = null; });
        finish(sid, start, order, answers, switches, [...(timeouts ? [`หมดเวลา ${timeouts} ข้อ`] : []), ...(auto ? ['ห้องสอบปิด ส่งอัตโนมัติ'] : [])], auto); };
      const show = () => { qEnd = Math.min(Date.now() + sec * 1000, closeT); $('#qn').textContent = `ข้อ ${i + 1}/${order.length}`; $('#qbox').innerHTML = qHtml(order[i], i); $('#nx').textContent = i === order.length - 1 ? 'ส่งคำตอบ' : 'ข้อถัดไป'; $('#tm').className = 'badge b-blue'; const f = $('#qbox input'); if (f && f.type !== 'radio' && f.type !== 'checkbox') f.focus(); draw(); };
      const next = (timedOut) => { collect(); if (timedOut) timeouts++; i++; if (i >= order.length) end(false); else show(); };
      const draw = () => { if (done) return; if (!document.body.contains($('#tm'))) { clearInterval(tick); return; } if (Date.now() >= closeT) { collect(); end(true); return; }
        const left = Math.max(0, Math.ceil((qEnd - Date.now()) / 1000)); $('#tm').textContent = `เหลือ ${left} วินาที`; $('#qbar').style.width = (left / sec * 100) + '%'; if (left <= 10) $('#tm').className = 'badge b-bad'; if (left <= 0) next(true); };
      const tick = setInterval(draw, 250);
      $('#xf').onsubmit = (e) => { e.preventDefault(); next(false); };
      show();
    };
    const take = (sid) => {
      const start = new Date(); const closeT = ex.close ? new Date(ex.close).getTime() : Infinity; const deadline = ex.timing === 'none' || ex.timing === 'perq' ? closeT : Math.min(start.getTime() + ex.minutes * 60000, closeT); let switches = 0; let finished = false;
      const shuf = (arr, on = ex.shuffle) => { const a = [...arr]; if (on) for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const order = shuf(ex.qids, ex.shuffleQ ?? ex.shuffle).map(id => A.q(id)).filter(Boolean);
      const optsOf = Object.fromEntries(order.map(q => [q.id, q.type === 'tf' ? q.options : shuf(q.options || [], ex.shuffleOpt ?? ex.shuffle)]));
      const qHtml = (q, i) => `<div class="xr-q" data-xq="${q.id}"><div class="xr-qh"><span class="xr-n">${i + 1}</span><div class="xr-qt">${esc(q.q)}${q.type === 'multi' ? '<span class="xr-hint">เลือกได้มากกว่าหนึ่งข้อ</span>' : ''}</div><span class="xr-pt">${Math.round(q.points * 100) / 100} คะแนน</span></div>${q.type === 'short' ? `<input class="input" name="${q.id}" autocomplete="off" placeholder="พิมพ์คำตอบ">` : `<div class="sv-choices">${optsOf[q.id].map((o, k) => `<label class="sv-choice"><input type="${q.type === 'multi' ? 'checkbox' : 'radio'}" name="${q.id}" value="${esc(o)}"><span>${q.type === 'tf' ? '' : `<b class="xr-k">${TH_OPT[k]}.</b> `}${esc(o)}</span></label>`).join('')}</div>`}</div>`;
      if (ex.timing === 'perq') return takePerQ(sid, start, order, closeT, qHtml);
      body.innerHTML = `<div class="xr-bar"><div class="xr-who"><span class="small muted-text">${esc(A.name(sid))}</span><b id="xrc">ตอบแล้ว 0/${order.length} ข้อ</b></div><span class="badge b-blue" id="tm" style="font-size:15px">--:--</span><div class="xr-prog"><i id="xrp"></i></div></div><form id="xf">${order.map(qHtml).join('')}<div class="error-text" id="err"></div><button class="btn btn-primary btn-lg" style="width:100%">ตรวจสอบและส่งคำตอบ</button></form>`;
      const cnt = () => { const fd = new FormData($('#xf')); const n = order.filter(q => q.type === 'multi' ? fd.getAll(q.id).length : !!fd.get(q.id)).length; $('#xrc').textContent = `ตอบแล้ว ${n}/${order.length} ข้อ`; $('#xrp').style.width = (n / order.length * 100) + '%'; order.forEach(q => { const b = $(`[data-xq="${q.id}"]`); if (b) b.classList.toggle('done', q.type === 'multi' ? fd.getAll(q.id).length > 0 : !!fd.get(q.id)); }); };
      $('#xf').addEventListener('change', cnt); $('#xf').addEventListener('input', cnt);
      const onVis = () => { if (document.hidden) switches++; }; document.addEventListener('visibilitychange', onVis);
      const submit = (auto) => { if (finished) return; finished = true; clearInterval(tick); document.removeEventListener('visibilitychange', onVis);
        const fd = new FormData($('#xf')); const answers = {}; order.forEach(q => { answers[q.id] = q.type === 'multi' ? fd.getAll(q.id) : (fd.get(q.id) ?? null); if (answers[q.id] === '') answers[q.id] = null; });
        finish(sid, start, order, answers, switches, auto ? ['หมดเวลา ส่งอัตโนมัติ'] : [], auto); };
      const tick = setInterval(() => { if (!document.body.contains($('#tm'))) { clearInterval(tick); return; } if (deadline === Infinity) { $('#tm').textContent = 'ไม่จำกัดเวลา'; return; } const left = Math.max(0, Math.round((deadline - Date.now()) / 1000)); $('#tm').textContent = `เหลือ ${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`; if (left <= 60) $('#tm').className = 'badge b-bad'; if (left <= 0) submit(true); }, 1000);
      $('#xf').onsubmit = (e) => { e.preventDefault(); const fd = new FormData(e.target); const blank = order.filter(q => q.type === 'multi' ? !fd.getAll(q.id).length : !fd.get(q.id)).length;
        modal({ title: 'ยืนยันส่งคำตอบ', body: `<p>${blank ? `ยังไม่ได้ตอบ <b>${blank}</b> ข้อ ` : 'ตอบครบทุกข้อแล้ว '}ส่งแล้วแก้ไขไม่ได้</p>`, foot: '<button class="btn btn-ghost" data-close>กลับไปทำต่อ</button><button class="btn btn-primary" id="ok">ส่งคำตอบ</button>', onMount: (el, close) => $('#ok', el).onclick = () => { close(); submit(false); } }); };
    };
    s1();
  }

  /* =====================================================================
     2) ประกาศและการสื่อสาร (รวมทุกวิชา)
     ===================================================================== */
  function annStatus(n) { if (!n.published) return 'draft'; if (n.scheduleAt && n.scheduleAt > nowLocal()) return 'scheduled'; return 'published'; }
  const ANN = { draft: ['ฉบับร่าง', 'b-grey'], scheduled: ['ตั้งเวลา', 'b-blue'], published: ['เผยแพร่แล้ว', 'b-ok'] };
  window.SC.annBadge = (n) => { const s = ANN[annStatus(n)]; return `<span class="badge ${s[1]}">${s[0]}${annStatus(n) === 'scheduled' ? ' · ' + fmtDT(n.scheduleAt) : ''}</span>`; };
  const allAnn = () => D().courses.filter(c => window.SC.canAccess(c.id)).flatMap(c => (D().announcements[c.id] || []).map(n => ({ n, c })));

  route('/communications', (v, p, q) => {
    const tab = q.s || 'all'; const cf = q.c || '';
    const draw = () => {
      const all = allAnn(); const cnt = (k) => all.filter(x => k === 'all' || annStatus(x.n) === k).length;
      const list = all.filter(x => (tab === 'all' || annStatus(x.n) === tab) && (!cf || x.c.id === cf)).sort((a, b) => (b.n.scheduleAt || b.n.date).localeCompare(a.n.scheduleAt || a.n.date));
      const link = (s, c2 = cf) => '#/communications?' + new URLSearchParams(Object.entries({ s, c: c2 }).filter(([, x]) => x && x !== 'all'));
      v.innerHTML = pageHead({ eyebrow: 'Communications', title: 'ประกาศและการสื่อสาร', sub: 'สร้างประกาศถึงหลายรายวิชาพร้อมกัน ตั้งเวลาเผยแพร่ หรือเก็บเป็นฉบับร่าง', actions: `<button class="btn btn-primary" id="new">${ic('plus')}สร้างประกาศ</button>` }) +
        `<section class="card"><div class="toolbar"><div class="seg">${[['all', 'ทั้งหมด'], ['published', 'เผยแพร่แล้ว'], ['scheduled', 'ตั้งเวลา'], ['draft', 'ฉบับร่าง']].map(([k, t]) => `<a class="btn btn-sm ${tab === k ? 'btn-primary' : 'btn-ghost'}" style="border:0" href="${link(k)}">${t} (${cnt(k)})</a>`).join('')}</div><div class="grow"></div><select class="input" id="cf" style="max-width:260px"><option value="">ทุกรายวิชา</option>${D().courses.filter(c => window.SC.canAccess(c.id)).map(c => `<option value="${c.id}" ${c.id === cf ? 'selected' : ''}>${esc(c.code)} กลุ่ม ${esc(c.section)}</option>`).join('')}</select></div>
        <ul class="list">${list.map(({ n, c }) => `<li style="align-items:flex-start"><div class="icon-chip">${ic('megaphone')}</div><div class="grow"><div class="flex" style="flex-wrap:wrap;gap:6px"><span class="t">${esc(n.title)}</span><span class="badge b-grey">${esc(c.code)} · ${esc(c.section)}</span>${window.SC.annBadge(n)}</div><p class="small muted-text mt-s">${esc(n.body)}</p>${annFiles(n)}<div class="s">สร้าง ${fmtDate(n.date)}</div></div><div class="flex" style="flex:none">${annStatus(n) !== 'published' ? `<button class="btn btn-soft btn-sm" data-pub="${c.id}|${n.id}">เผยแพร่ตอนนี้</button>` : ''}<button class="icon-btn" data-e="${c.id}|${n.id}" title="แก้ไข">${ic('edit')}</button><button class="icon-btn" data-d="${c.id}|${n.id}" title="ลบ">${ic('trash')}</button></div></li>`).join('') || `<li><div class="empty grow">${ic('megaphone')}<p>ไม่มีประกาศในหมวดนี้</p></div></li>`}</ul></section>`;
      $('#cf').onchange = (e) => go(link(tab, e.target.value).slice(1));
      $('#new').onclick = () => annForm(null, null, draw);
      const find = (key) => { const [cid, nid] = key.split('|'); return { cid, n: D().announcements[cid].find(x => x.id === nid) }; };
      $$('[data-pub]').forEach(b => b.onclick = () => { const { n } = find(b.dataset.pub); n.published = true; n.scheduleAt = ''; save(); draw(); toast('เผยแพร่แล้ว'); });
      $$('[data-e]').forEach(b => b.onclick = () => { const { cid, n } = find(b.dataset.e); annForm(cid, n, draw); });
      $$('[data-d]').forEach(b => b.onclick = async () => { const { cid, n } = find(b.dataset.d); if (await confirmBox('ลบประกาศ', `ลบ “${esc(n.title)}” ของ ${esc(course(cid).code)}`, 'ลบ')) { D().announcements[cid] = D().announcements[cid].filter(x => x !== n); save(); draw(); } });
    };
    draw();
  }, { nav: '/communications', crumbs: () => '<b>ประกาศและการสื่อสาร</b>' });

  // ---- ไฟล์แนบในประกาศ: ลิงก์ (ไม่จำกัดขนาด) หรือไฟล์เล็กเก็บในระบบ (ไม่เกิน 1 MB ต่อไฟล์ สูงสุด 3 ไฟล์) ----
  const ANN_MAX = 1024 * 1024, ANN_N = 3;
  const fSize = (b) => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const fIcon = (a) => a.url ? 'link' : /pdf|doc|txt|sheet|xls|csv|ppt|presentation/i.test(a.type + a.name) ? 'file' : /image/.test(a.type) ? 'file' : 'file';
  function annFiles(n) { const fs = n.files || []; if (!fs.length) return '';
    return `<div class="ann-files">${fs.map((a, i) => a.url ? `<a class="ann-file" href="${esc(a.url)}" target="_blank" rel="noopener">${ic('link')}<span>${esc(a.name || a.url)}</span></a>` : `<button type="button" class="ann-file" data-annf="${esc(n.id)}|${i}">${ic('download')}<span>${esc(a.name)}</span><small>${fSize(a.size || 0)}</small></button>`).join('')}</div>`; }
  document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-annf]'); if (!b) return; const [nid, i] = b.dataset.annf.split('|');
    const n = Object.values(D().announcements || {}).flat().find(x => x.id === nid); const a = n?.files?.[+i]; if (!a?.data) return;
    const bin = atob(a.data.split(',')[1] || ''); const u8 = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
    const url = URL.createObjectURL(new Blob([u8], { type: a.type || 'application/octet-stream' })); const el = document.createElement('a'); el.href = url; el.download = a.name; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); });
  window.SC.annFiles = annFiles;

  function annForm(cid, n, done, pre) {
    const isNew = !n; const cs = D().courses.filter(c => window.SC.canAccess(c.id)); const mode0 = n ? annStatus(n) : 'published';
    modal({ title: isNew ? 'สร้างประกาศ' : 'แก้ไขประกาศ', wide: true, body: `<div class="field"><label>หัวข้อ</label><input class="input" id="t" value="${esc(n?.title || '')}"></div><div class="field"><label>รายละเอียด</label><textarea class="input" id="bd" style="min-height:120px">${esc(n?.body || '')}</textarea></div>
      <div class="field"><label>ไฟล์แนบ / ลิงก์</label><div class="ann-att" id="att"></div><div class="row mt-s" style="gap:8px;flex-wrap:wrap"><label class="btn btn-ghost btn-sm" style="cursor:pointer">${ic('upload')}แนบไฟล์<input type="file" id="af" multiple hidden></label><input class="input input-sm grow" id="al" placeholder="วางลิงก์ เช่น Google Drive, YouTube แล้วกดเพิ่ม" style="min-width:220px"><button type="button" class="btn btn-soft btn-sm" id="alAdd">${ic('plus')}เพิ่มลิงก์</button></div><p class="small muted-text mt-s">ไฟล์ละไม่เกิน 1 MB สูงสุด ${ANN_N} ไฟล์ ไฟล์ใหญ่กว่านี้ให้อัปโหลดขึ้น Google Drive แล้ววางลิงก์แทน</p></div>
      <div class="field"><label>${isNew ? 'ส่งถึงรายวิชา (เลือกได้หลายวิชา)' : 'รายวิชา'}</label><div class="chips">${isNew ? cs.map(c => `<label class="chip flex" style="cursor:pointer"><input type="checkbox" data-c="${c.id}" ${pre === c.id ? 'checked' : ''}> ${esc(c.code)} กลุ่ม ${esc(c.section)}</label>`).join('') : `<span class="chip">${esc(course(cid).code)} กลุ่ม ${esc(course(cid).section)}</span>`}</div></div>
      <div class="field"><label>การเผยแพร่</label><div class="seg">${[['published', 'เผยแพร่ทันที'], ['scheduled', 'ตั้งเวลา'], ['draft', 'บันทึกร่าง']].map(([k, t]) => `<button type="button" data-m="${k}" class="${k === mode0 ? 'on' : ''}">${t}</button>`).join('')}</div></div><div class="field ${mode0 === 'scheduled' ? '' : 'hide'}" id="schF"><label>เวลาเผยแพร่</label><input class="input" type="datetime-local" id="at" value="${esc(n?.scheduleAt || '')}" min="${nowLocal()}"></div><div class="error-text" id="err"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก</button>`,
      onMount: (el, close) => { let mode = mode0; const files = (n?.files || []).map(a => ({ ...a }));
        const drawAtt = () => { $('#att', el).innerHTML = files.map((a, i) => `<span class="ann-file">${ic(a.url ? 'link' : 'file')}<span>${esc(a.name || a.url)}</span>${a.size ? `<small>${fSize(a.size)}</small>` : ''}<button type="button" class="icon-btn" data-rmf="${i}" aria-label="เอาออก">${ic('x')}</button></span>`).join(''); $$('[data-rmf]', el).forEach(b => b.onclick = () => { files.splice(+b.dataset.rmf, 1); drawAtt(); }); };
        drawAtt();
        $('#af', el).onchange = async (ev) => { const errs = []; for (const f of ev.target.files) { if (files.filter(a => !a.url).length >= ANN_N) { errs.push(`แนบไฟล์ได้สูงสุด ${ANN_N} ไฟล์`); break; } if (f.size > ANN_MAX) { errs.push(`“${f.name}” ใหญ่ ${fSize(f.size)} เกิน 1 MB ให้ใช้ลิงก์ Google Drive แทน`); continue; }
            const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); }); files.push({ name: f.name, type: f.type, size: f.size, data }); }
          ev.target.value = ''; $('#err', el).textContent = errs.join(' · '); drawAtt(); };
        $('#alAdd', el).onclick = () => { const u = $('#al', el).value.trim(); if (!/^https?:\/\/\S+$/.test(u)) { $('#err', el).textContent = 'ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://'; return; } files.push({ name: u.replace(/^https?:\/\//, '').slice(0, 60), url: u }); $('#al', el).value = ''; $('#err', el).textContent = ''; drawAtt(); };
        $$('[data-m]', el).forEach(b => b.onclick = () => { mode = b.dataset.m; $$('[data-m]', el).forEach(x => x.classList.toggle('on', x === b)); $('#schF', el).classList.toggle('hide', mode !== 'scheduled'); });
        $('#ok', el).onclick = () => { const t = $('#t', el).value.trim(); if (!t) { $('#err', el).textContent = 'กรุณากรอกหัวข้อ'; return; } const at = $('#at', el).value;
          if (mode === 'scheduled' && (!at || at <= nowLocal())) { $('#err', el).textContent = 'กรุณาเลือกเวลาเผยแพร่ในอนาคต'; return; }
          const fields = { title: t, body: $('#bd', el).value, files: files.map(a => ({ ...a })), published: mode !== 'draft', scheduleAt: mode === 'scheduled' ? at : '' };
          if (isNew) { const ids = $$('[data-c]:checked', el).map(x => x.dataset.c); if (!ids.length) { $('#err', el).textContent = 'กรุณาเลือกอย่างน้อย 1 รายวิชา'; return; } const g = uid('g'); ids.forEach(id => (D().announcements[id] = D().announcements[id] || []).unshift({ id: uid('n'), group: g, date: today(), ...fields })); toast(`สร้างประกาศถึง ${ids.length} รายวิชาแล้ว`); }
          else { Object.assign(n, fields); toast('บันทึกแล้ว'); }
          save(); close(); done(); }; } });
  }
  window.SC.annForm = annForm; window.SC.gradeAnswer = gradeAnswer; window.SC.examForm = examForm; window.SC.bankView = bankView; window.SC.itemAnalysis = itemAnalysis; window.SC.runExam = runExam; window.SC.QTYPE = QTYPE;

  /* =====================================================================
     3) ตารางสอนและปฏิทิน
     ===================================================================== */
  const DOW = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const COLORS = ['#2563C9', '#0E7490', '#4338CA', '#0F766E', '#7C3AED'];
  function itemsOn(dateStr) {
    const d = new Date(dateStr + 'T00:00'); const out = [];
    D().courses.forEach((c, i) => (c.slots || []).forEach(s => { if (s.day === d.getDay() && dateStr >= c.start && dateStr <= c.end) out.push({ kind: 'class', title: `${c.code} ${c.name}`, sub: `กลุ่ม ${c.section} · ${s.room || ''}`, start: s.start, end: s.end, color: COLORS[i % COLORS.length], href: `#/course/${c.id}`, place: s.room, cid: c.id }); }));
    D().events.filter(e => e.date === dateStr).forEach(e => out.push({ kind: 'event', title: e.title, sub: e.place, start: e.start, end: e.end, color: '#B7791F', id: e.id, place: e.place, note: e.note }));
    D().activities.filter(a => a.date === dateStr).forEach(a => out.push({ kind: 'act', title: a.name, sub: 'ลงทะเบียนกิจกรรม', start: a.start.slice(11, 16), end: a.end.slice(11, 16), color: '#0F766E', href: `#/activities/${a.id}` }));
    D().assignments.filter(a => !a.archived && a.due === dateStr).forEach(a => out.push({ kind: 'due', title: 'กำหนดส่ง: ' + a.title, sub: course(a.courseId)?.code, allDay: true, href: `#/course/${a.courseId}/scores?a=${a.id}` }));
    return out.sort((a, b) => (a.allDay ? '' : a.start).localeCompare(b.allDay ? '' : b.start));
  }
  window.SC.itemsOn = itemsOn;
  const toMin = (t) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
  const gcalLink = (it, date) => { const d = date.replace(/-/g, ''); const t = (x) => x.replace(':', '') + '00'; const p = new URLSearchParams({ action: 'TEMPLATE', text: it.title, dates: it.allDay ? `${d}/${d}` : `${d}T${t(it.start)}/${d}T${t(it.end)}`, ctz: 'Asia/Bangkok', details: it.sub || '', location: it.place || '' }); return 'https://calendar.google.com/calendar/render?' + p; };

  route('/schedule', (v, p, q) => {
    const view = q.v || 'week'; const off = +(q.w || 0);
    const base = new Date(); base.setHours(0, 0, 0, 0); const mon = new Date(base); mon.setDate(base.getDate() - ((base.getDay() + 6) % 7) + off * 7);
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; });
    const H0 = 8, H1 = 20, PX = 52;
    const head = pageHead({ eyebrow: 'Schedule', title: 'ตารางสอนและปฏิทิน', sub: 'คาบสอนประจำสัปดาห์ กิจกรรม และกำหนดส่งงาน', actions: `<button class="btn btn-ghost" id="ics">${ic('download')}ส่งออก .ics ทั้งหมด</button><button class="btn btn-ghost" id="gcal">${ic('calendar')}เชื่อมต่อ Google Calendar</button><button class="btn btn-primary" id="addEv">${ic('plus')}เพิ่มกิจกรรม</button>` });
    const tabs = `<div class="flex mb" style="flex-wrap:wrap;gap:10px"><div class="seg"><a class="btn btn-sm ${view === 'week' ? 'btn-primary' : 'btn-ghost'}" style="border:0" href="#/schedule?v=week&w=${off}">ตารางสอน</a><a class="btn btn-sm ${view === 'list' ? 'btn-primary' : 'btn-ghost'}" style="border:0" href="#/schedule?v=list">รายการปฏิทิน</a><a class="btn btn-sm btn-ghost" style="border:0" href="#/calendar">รายเดือน</a></div>${view === 'week' ? `<div class="grow"></div><a class="btn btn-ghost btn-sm" href="#/schedule?w=${off - 1}" aria-label="สัปดาห์ก่อน">${ic('arrowLeft')}</a><a class="btn btn-soft btn-sm" href="#/schedule?w=0">สัปดาห์นี้</a><a class="btn btn-ghost btn-sm" href="#/schedule?w=${off + 1}" aria-label="สัปดาห์ถัดไป">${ic('arrowRight')}</a><span class="small muted-text">${days[0].getDate()} ${TH_M[days[0].getMonth()]} – ${days[6].getDate()} ${TH_M[days[6].getMonth()]} ${days[6].getFullYear() + 543}</span>` : '<div class="grow"></div>'}<button class="btn btn-ghost btn-sm" id="slots">${ic('settings')}ตั้งค่าคาบสอน</button></div>`;
    let body = '';
    if (view === 'week') {
      const tday = today();
      body = `<section class="card week-card"><div class="week-scroll"><div class="week-grid" style="--rows:${H1 - H0};--px:${PX}px"><div class="wk-corner"></div>${days.map(d => `<div class="wk-head ${ymd(d) === tday ? 'is-today' : ''}"><span>${DOW[d.getDay()].slice(0, 2)}</span><b>${d.getDate()}</b></div>`).join('')}
        <div class="wk-allday-label">ทั้งวัน</div>${days.map(d => `<div class="wk-allday">${itemsOn(ymd(d)).filter(i => i.allDay).map(i => `<a class="wk-chip" href="${i.href}" title="${esc(i.title)}">${esc(i.title)}</a>`).join('')}</div>`).join('')}
        <div class="wk-times">${Array.from({ length: H1 - H0 }, (_, i) => `<div>${String(H0 + i).padStart(2, '0')}:00</div>`).join('')}</div>${days.map(d => `<div class="wk-col ${ymd(d) === tday ? 'is-today' : ''}">${itemsOn(ymd(d)).filter(i => !i.allDay).map(i => { const top = (Math.max(toMin(i.start), H0 * 60) - H0 * 60) / 60 * PX; const h = Math.max(26, (Math.min(toMin(i.end), H1 * 60) - Math.max(toMin(i.start), H0 * 60)) / 60 * PX - 3);
          return `<${i.href ? `a href="${i.href}"` : `button type="button" data-ev="${i.id}"`} class="wk-item" style="top:${top}px;height:${h}px;--c:${i.color}" title="${esc(i.title)}"><b>${esc(i.title)}</b><span>${i.start}–${i.end}${i.sub ? ' · ' + esc(i.sub) : ''}</span></${i.href ? 'a' : 'button'}>`; }).join('')}</div>`).join('')}</div></div></section>
        <div class="row mt small muted-text">${D().courses.map((c, i) => `<span class="flex" style="gap:6px"><i style="width:10px;height:10px;border-radius:3px;background:${COLORS[i % COLORS.length]}"></i>${esc(c.code)}</span>`).join('')}<span class="flex" style="gap:6px"><i style="width:10px;height:10px;border-radius:3px;background:#B7791F"></i>กิจกรรมส่วนตัว</span><span class="flex" style="gap:6px"><i style="width:10px;height:10px;border-radius:3px;background:#0F766E"></i>ลงทะเบียนกิจกรรม</span></div>`;
    } else {
      const rows = []; for (let i = 0; i < 30; i++) { const d = new Date(base); d.setDate(base.getDate() + i); const k = ymd(d); itemsOn(k).forEach(it => rows.push({ k, d, it })); }
      body = `<section class="card"><ul class="list">${rows.map(({ k, d, it }) => `<li><div class="date-chip one"><b>${d.getDate()}</b> <span>${TH_M[d.getMonth()]}</span></div><div class="grow"><div class="t">${it.href ? `<a href="${it.href}">${esc(it.title)}</a>` : esc(it.title)}</div><div class="s">${DOW[d.getDay()]} · ${it.allDay ? 'ทั้งวัน' : `${it.start}–${it.end} น.`}${it.sub ? ' · ' + esc(it.sub) : ''}</div></div><span class="badge ${{ class: 'b-blue', event: 'b-warn', act: 'b-ok', due: 'b-bad' }[it.kind]}">${{ class: 'คาบสอน', event: 'กิจกรรม', act: 'ลงทะเบียน', due: 'กำหนดส่ง' }[it.kind]}</span><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${esc(gcalLink(it, k))}" title="เพิ่มลง Google Calendar">${ic('plus')}Google</a></li>`).join('') || '<li class="muted-text">ไม่มีรายการใน 30 วันข้างหน้า</li>'}</ul></section>`;
    }
    v.innerHTML = head + tabs + body;
    $('#addEv').onclick = () => eventForm(null);
    $('#ics').onclick = () => { download('spu-smartclass.ics', buildICS(), 'text/calendar;charset=utf-8'); toast('ส่งออกไฟล์ .ics แล้ว'); };
    $('#gcal').onclick = () => modal({ title: 'เชื่อมต่อ Google Calendar', body: `<ol style="padding-left:20px;margin:0;line-height:1.9"><li>กด <b>ดาวน์โหลด .ics</b> ด้านล่าง</li><li>เปิด Google Calendar › การตั้งค่า › <b>นำเข้าและส่งออก</b></li><li>เลือกไฟล์ที่ดาวน์โหลด แล้วเลือกปฏิทินที่ต้องการ กด <b>นำเข้า</b></li></ol><div class="note mt">คาบสอนจะซ้ำทุกสัปดาห์จนจบภาคการศึกษา ถ้าต้องการเพิ่มทีละรายการ ใช้ปุ่ม “Google” ในแท็บรายการปฏิทิน<br>การซิงก์อัตโนมัติสองทางต้องเชื่อม Google API ผ่าน Server</div>`, foot: `<a class="btn btn-ghost" href="https://calendar.google.com/calendar/r/settings/export" target="_blank" rel="noopener">เปิดหน้านำเข้าของ Google</a><button class="btn btn-primary" id="dl">${ic('download')}ดาวน์โหลด .ics</button>`, onMount: (el) => $('#dl', el).onclick = () => download('spu-smartclass.ics', buildICS(), 'text/calendar;charset=utf-8') });
    $('#slots').onclick = slotsForm;
    $$('[data-ev]').forEach(b => b.onclick = () => eventForm(D().events.find(e => e.id === b.dataset.ev)));
    const sc = $('.week-scroll'); if (sc) sc.scrollTop = 0;
  }, { nav: '/schedule', crumbs: () => '<b>ตารางสอนและปฏิทิน</b>' });

  function eventForm(e) {
    const isNew = !e; e = e || { id: uid('ev'), title: '', date: today(), start: '09:00', end: '10:00', place: '', note: '' };
    modal({ title: isNew ? 'เพิ่มกิจกรรม' : 'แก้ไขกิจกรรม', body: `<div class="field"><label>ชื่อกิจกรรม</label><input class="input" id="t" value="${esc(e.title)}"></div><div class="field"><label>วันที่</label><input class="input" type="date" id="d" value="${e.date}"></div><div class="row-2"><div class="field"><label>เริ่ม</label><input class="input" type="time" id="s" value="${e.start}"></div><div class="field"><label>สิ้นสุด</label><input class="input" type="time" id="en" value="${e.end}"></div></div><div class="field"><label>สถานที่</label><input class="input" id="pl" value="${esc(e.place)}"></div><div class="field"><label>หมายเหตุ</label><input class="input" id="nt" value="${esc(e.note)}"></div><div class="error-text" id="err"></div>`,
      foot: `${isNew ? '' : `<button class="btn btn-danger" id="del">${ic('trash')}ลบ</button><a class="btn btn-ghost" target="_blank" rel="noopener" href="${esc(gcalLink({ title: e.title, start: e.start, end: e.end, place: e.place, sub: e.note }, e.date))}">เพิ่มลง Google</a>`}<span class="grow"></span><button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก</button>`,
      onMount: (el, close) => { $('#ok', el).onclick = () => { const t = $('#t', el).value.trim(); const s = $('#s', el).value, en = $('#en', el).value; if (!t) { $('#err', el).textContent = 'กรุณากรอกชื่อกิจกรรม'; return; } if (!s || !en || en <= s) { $('#err', el).textContent = 'เวลาสิ้นสุดต้องหลังเวลาเริ่ม'; return; }
        Object.assign(e, { title: t, date: $('#d', el).value, start: s, end: en, place: $('#pl', el).value.trim(), note: $('#nt', el).value.trim() }); if (isNew) D().events.push(e); save(); close(); toast('บันทึกกิจกรรมแล้ว'); render(); };
        if ($('#del', el)) $('#del', el).onclick = () => { D().events = D().events.filter(x => x !== e); save(); close(); toast('ลบกิจกรรมแล้ว'); render(); }; } });
  }

  function slotsForm() {
    const cs = D().courses.filter(c => window.SC.canAccess(c.id));
    const row = (cid, s = { day: 1, start: '09:00', end: '12:00', room: '' }) => `<div class="row slot-row mt-s" data-cid="${cid}"><select class="input input-sm" data-k="day" style="width:auto">${DOW.map((d, i) => `<option value="${i}" ${+s.day === i ? 'selected' : ''}>${d}</option>`).join('')}</select><input class="input input-sm" type="time" data-k="start" value="${s.start}" style="width:auto"><span>–</span><input class="input input-sm" type="time" data-k="end" value="${s.end}" style="width:auto"><input class="input input-sm grow" data-k="room" value="${esc(s.room)}" placeholder="ห้องเรียน" style="min-width:140px"><button type="button" class="icon-btn" data-rm aria-label="ลบคาบ">${ic('x')}</button></div>`;
    modal({ title: 'ตั้งค่าคาบสอนประจำสัปดาห์', wide: true, body: cs.map(c => `<div class="card card-pad mb"><div class="flex" style="justify-content:space-between"><b>${esc(c.code)} ${esc(c.name)} · กลุ่ม ${esc(c.section)}</b><button type="button" class="btn btn-soft btn-sm" data-add="${c.id}">${ic('plus')}เพิ่มคาบ</button></div><div data-box="${c.id}">${(c.slots || []).map(s => row(c.id, s)).join('')}</div><p class="small muted-text mt-s">ช่วงภาคเรียน ${fmtDate(c.start)} – ${fmtDate(c.end)}</p></div>`).join('') + '<div class="error-text" id="err"></div>',
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึกตารางสอน</button>`,
      onMount: (el, close) => {
        const bindRm = () => $$('[data-rm]', el).forEach(b => b.onclick = () => b.closest('.slot-row').remove()); bindRm();
        $$('[data-add]', el).forEach(b => b.onclick = () => { $(`[data-box="${b.dataset.add}"]`, el).insertAdjacentHTML('beforeend', row(b.dataset.add)); bindRm(); });
        $('#ok', el).onclick = () => { const next = {}; let bad = false; $$('.slot-row', el).forEach(r => { const s = Object.fromEntries($$('[data-k]', r).map(i => [i.dataset.k, i.value])); s.day = +s.day; if (!s.start || !s.end || s.end <= s.start) bad = true; (next[r.dataset.cid] = next[r.dataset.cid] || []).push(s); });
          if (bad) { $('#err', el).textContent = 'มีคาบที่เวลาสิ้นสุดไม่หลังเวลาเริ่ม'; return; } cs.forEach(c => c.slots = next[c.id] || []); save(); close(); toast('บันทึกตารางสอนแล้ว'); render(); };
      } });
  }

  function buildICS() {
    const e = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
    const dt = (d, t) => d.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SPU SmartClass//TH', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:SPU SmartClass', 'X-WR-TIMEZONE:Asia/Bangkok', 'BEGIN:VTIMEZONE', 'TZID:Asia/Bangkok', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0700', 'TZOFFSETTO:+0700', 'TZNAME:ICT', 'END:STANDARD', 'END:VTIMEZONE'];
    const ev = (uidv, sum, start, end, loc, desc, extra = []) => L.push('BEGIN:VEVENT', 'UID:' + uidv + '@spu-smartclass', 'DTSTAMP:' + stamp, ...start, ...end, 'SUMMARY:' + e(sum), ...(loc ? ['LOCATION:' + e(loc)] : []), ...(desc ? ['DESCRIPTION:' + e(desc)] : []), ...extra, 'END:VEVENT');
    D().courses.forEach(c => (c.slots || []).forEach((s, i) => { const d0 = new Date(c.start + 'T00:00'); while (d0.getDay() !== s.day) d0.setDate(d0.getDate() + 1); const first = ymd(d0);
      ev(`${c.id}-slot${i}`, `${c.code} ${c.name} (กลุ่ม ${c.section})`, ['DTSTART;TZID=Asia/Bangkok:' + dt(first, s.start)], ['DTEND;TZID=Asia/Bangkok:' + dt(first, s.end)], s.room, 'คาบสอนประจำสัปดาห์', ['RRULE:FREQ=WEEKLY;UNTIL=' + c.end.replace(/-/g, '') + 'T235959Z']); }));
    D().events.forEach(x => ev(x.id, x.title, ['DTSTART;TZID=Asia/Bangkok:' + dt(x.date, x.start)], ['DTEND;TZID=Asia/Bangkok:' + dt(x.date, x.end)], x.place, x.note));
    D().assignments.filter(a => !a.archived).forEach(a => { const n = new Date(a.due + 'T00:00'); n.setDate(n.getDate() + 1); ev('due-' + a.id, 'กำหนดส่ง: ' + a.title + ' (' + (course(a.courseId)?.code || '') + ')', ['DTSTART;VALUE=DATE:' + a.due.replace(/-/g, '')], ['DTEND;VALUE=DATE:' + ymd(n).replace(/-/g, '')], '', ''); });
    D().activities.forEach(a => ev('act-' + a.id, a.name, ['DTSTART;TZID=Asia/Bangkok:' + a.start.replace(/[-:]/g, '') + '00'], ['DTEND;TZID=Asia/Bangkok:' + a.end.replace(/[-:]/g, '') + '00'], '', 'ลงทะเบียนกิจกรรม'));
    L.push('END:VCALENDAR');
    return L.join('\r\n');
  }

  /* =====================================================================
     4) ประวัติการเปลี่ยนแปลงคะแนน
     ===================================================================== */
  route('/settings/audit', (v, p, q) => {
    let cf = q.c || '', term = '', limit = 50;
    const draw = () => {
      const all = (D().audit || []).filter(x => (!cf || x.cid === cf) && (!term || (x.sid + sname(x.sid) + x.by + x.note + x.channel).toLowerCase().includes(term)));
      const aTitle = (id) => D().assignments.find(a => a.id === id)?.title || '(ลบแล้ว)';
      const f = (x) => x == null ? '<span class="muted-text">ว่าง</span>' : x;
      v.innerHTML = pageHead({ eyebrow: 'Audit log', title: 'ประวัติการเปลี่ยนแปลงคะแนน', sub: 'บันทึกทุกครั้งที่มีการเพิ่ม แก้ หรือลบคะแนน ทั้งจากตาราง การวาง การนำเข้า คะแนนกลุ่ม และห้องสอบ', back: '/settings', actions: `<button class="btn btn-ghost" id="exp">${ic('download')}ส่งออก</button>` }) +
        `<section class="card"><div class="toolbar"><select class="input" id="cf" style="max-width:260px"><option value="">ทุกรายวิชา</option>${D().courses.map(c => `<option value="${c.id}" ${c.id === cf ? 'selected' : ''}>${esc(c.code)} กลุ่ม ${esc(c.section)}</option>`).join('')}</select><label class="search">${ic('search')}<input id="sq" placeholder="ค้นหานักศึกษา ผู้ดำเนินการ หรือหมายเหตุ" value="${esc(term)}"></label><span class="grow"></span><span class="small muted-text">${all.length} รายการ</span></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>วันและเวลา</th><th>ผู้ดำเนินการ</th><th>ช่องทาง</th><th>รายวิชา</th><th>นักศึกษา</th><th>รายการประเมิน</th><th class="c">ค่าเดิม → ค่าใหม่</th><th>หมายเหตุ</th></tr></thead><tbody>${all.slice(0, limit).map(x => `<tr><td class="mono small">${fmtDT(x.at)}</td><td>${esc(x.by)}</td><td class="small">${esc(x.channel)}</td><td class="small">${esc(course(x.cid)?.code || '')}</td><td><span class="mono small muted-text">${x.sid}</span> ${esc(sname(x.sid))}</td><td class="small">${esc(aTitle(x.aid))}</td><td class="c mono">${f(x.old)} → <b>${f(x.new)}</b></td><td class="small">${esc(x.note || '–')}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">ยังไม่มีประวัติ ลองแก้คะแนนแล้วกด “ตรวจสอบและบันทึกคะแนน”</td></tr>'}</tbody></table></div>${all.length > limit ? `<div class="pager"><button id="more" style="width:auto;padding:0 14px">แสดงเพิ่มเติม</button></div>` : ''}</section>`;
      $('#cf').onchange = (e) => { cf = e.target.value; draw(); };
      $('#sq').oninput = (e) => { term = e.target.value.toLowerCase(); const pos = e.target.selectionStart; draw(); $('#sq').focus(); $('#sq').setSelectionRange(pos, pos); };
      if ($('#more')) $('#more').onclick = () => { limit += 50; draw(); };
      $('#exp').onclick = () => exportRows('score-audit', [['วันและเวลา', 'ผู้ดำเนินการ', 'ช่องทาง', 'รายวิชา', 'รหัสนักศึกษา', 'ชื่อ', 'รายการประเมิน', 'ค่าเดิม', 'ค่าใหม่', 'หมายเหตุ'], ...all.map(x => [fmtDT(x.at), x.by, x.channel, course(x.cid)?.code || '', x.sid, sname(x.sid), aTitle(x.aid), x.old ?? '', x.new ?? '', x.note])], 'xls');
    };
    draw();
  }, { nav: '/settings', crumbs: () => '<a href="#/settings">ตั้งค่า</a> / <b>ประวัติการเปลี่ยนแปลงคะแนน</b>' });

  /* ---------- ลงทะเบียนแท็บข้อสอบในรายวิชา ---------- */
  const TL = window.SC.courseTabList; const at = TL.findIndex(t => t[0] === 'assignments');
  if (!TL.some(t => t[0] === 'exams')) TL.splice(at + 1, 0, ['exams', 'award', 'ข้อสอบ']);
  window.SC.courseTabs.exams = examsTab;
})();
