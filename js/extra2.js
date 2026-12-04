/* ส่วนเพิ่มชุดที่ 2: งานที่ต้องดำเนินการ, นักศึกษาที่ต้องติดตาม, คัดลอก/เก็บถาวรงาน, แก้ไขรายชื่อ, ตั้งค่าและสิทธิ์, Live Wall, นาฬิกาสอบ */
(function () {
  const { ic, $, $$, esc, fmtDate, fmtTime, fmtDT, today, uid, nowLocal, toast, modal, confirmBox, exportRows, parseCSV,
    D, student, course, sname, courseStudents, courseAssign, groupOf, me, route, go, render, pageHead, save, hashPin, canAccess } = window.SC;
  D().prefs = D().prefs || { displayName: '', email: '', dateFmt: 'th', notifyMissing: true };
  const myCourses = () => D().courses.filter(c => canAccess(c.id));
  const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / 86400000);

  /* ---------- 1) งานที่ต้องดำเนินการ ---------- */
  function taskRows() {
    const t = today(); const rows = [];
    for (const c of myCourses()) for (const a of courseAssign(c.id)) {
      const ids = D().enroll[c.id]; const sc = D().scores[a.id] || {}; const sub = D().subs[a.id] || {};
      const filled = ids.filter(id => sc[id] != null).length; const pend = ids.filter(id => sub[id] && sc[id] == null).length; const d = daysBetween(t, a.due);
      const st = pend ? 'review' : d < 0 && filled < ids.length ? 'overdue' : d >= 0 && d <= 7 ? 'soon' : filled < ids.length ? 'open' : 'done';
      if (st !== 'done') rows.push({ a, c, filled, n: ids.length, pend, d, st });
    }
    return rows.sort((x, y) => x.a.due.localeCompare(y.a.due));
  }
  const TST = { review: ['รอตรวจ', 'b-warn'], overdue: ['เกินกำหนด', 'b-bad'], soon: ['ใกล้ครบกำหนด', 'b-blue'], open: ['เปิดรับ', 'b-grey'] };
  window.SC.todoPage = (v, p, q) => {
    const f = q.f || 'all'; const rows = taskRows(); const cnt = (k) => rows.filter(r => k === 'all' || r.st === k).length; const list = rows.filter(r => f === 'all' || r.st === f);
    v.innerHTML = pageHead({ eyebrow: 'To-do', title: 'งานที่ต้องดำเนินการ', sub: 'งานที่รอตรวจ ใกล้ครบกำหนด และเกินกำหนดจากทุกรายวิชา' }) + `<section class="card"><div class="toolbar"><div class="seg">${[['all', 'ทั้งหมด'], ['review', 'รอตรวจ'], ['soon', 'ใกล้ครบกำหนด'], ['overdue', 'เกินกำหนด']].map(([k, t]) => `<a class="btn btn-sm ${f === k ? 'btn-primary' : 'btn-ghost'}" style="border:0" href="#/todo?f=${k}">${t} (${cnt(k)})</a>`).join('')}</div></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>รายการ</th><th>รายวิชา</th><th>ประเภท</th><th>กำหนดส่ง</th><th>บันทึกคะแนน</th><th>สถานะ</th><th class="num">ดำเนินการ</th></tr></thead><tbody>${list.map(r => `<tr><td class="wrap"><b style="font-weight:500">${esc(r.a.title)}</b>${r.pend ? `<div class="small muted-text">ส่งแล้วรอคะแนน ${r.pend} คน</div>` : ''}</td><td class="small">${esc(r.c.code)} · ${esc(r.c.section)}</td><td>${r.a.type === 'group' ? '<span class="badge b-blue">กลุ่ม</span>' : '<span class="badge b-grey">เดี่ยว</span>'}</td><td>${fmtDate(r.a.due)}<div class="small muted-text">${r.d < 0 ? `เลยมา ${-r.d} วัน` : r.d === 0 ? 'วันนี้' : `อีก ${r.d} วัน`}</div></td><td style="min-width:130px"><div class="flex"><div class="progress grow"><i style="width:${r.filled / r.n * 100}%"></i></div><span class="small mono">${r.filled}/${r.n}</span></div></td><td><span class="badge ${TST[r.st][1]}">${TST[r.st][0]}</span></td><td class="actions-cell"><a class="btn btn-soft btn-sm" href="#/course/${r.c.id}/scores?a=${r.a.id}">บันทึกคะแนน</a></td></tr>`).join('') || `<tr><td colspan="7"><div class="empty">${ic('checkCircle')}<p>ไม่มีงานในหมวดนี้</p></div></td></tr>`}</tbody></table></div></section>`;
  };
  route('/todo', (v, p, q) => window.SC.todoPage(v, p, q), { nav: '/todo', crumbs: () => '<b>งานที่ต้องดำเนินการ</b>' });

  /* ---------- 2) นักศึกษาที่ต้องติดตาม ---------- */
  function riskList() {
    const out = []; const t = today();
    for (const c of myCourses()) {
      const rounds = D().rounds.filter(r => r.courseId === c.id && r.date <= t); const past = courseAssign(c.id).filter(a => a.due < t);
      for (const s of courseStudents(c.id)) {
        const reasons = []; const miss = past.filter(a => D().scores[a.id]?.[s.id] == null).length; const absent = rounds.filter(r => !r.records[s.id]).length;
        if (miss >= 1) reasons.push(`คะแนนขาด ${miss} งาน`); if (absent >= 2) reasons.push(`ขาดเรียน ${absent} ครั้ง`);
        const flags = D().exams.filter(x => x.courseId === c.id).flatMap(x => x.attempts.filter(a => a.sid === s.id && a.flags.length)); if (flags.length) reasons.push('มีเหตุผิดปกติในการสอบ');
        if (reasons.length) out.push({ s, c, reasons, score: miss * 2 + absent + flags.length });
      }
    }
    return out.sort((a, b) => b.score - a.score);
  }
  route('/followups', (v, p, q) => {
    const tab = q.t || 'risk';
    const draw = () => {
      const risk = riskList(); const notes = Object.entries(D().followups || {}).flatMap(([sid, list]) => list.map((n, i) => ({ sid, n, i }))).sort((a, b) => b.n.at.localeCompare(a.n.at));
      const openN = notes.filter(x => (x.n.status || 'open') === 'open').length;
      v.innerHTML = pageHead({ eyebrow: 'Follow-up', title: 'นักศึกษาที่ต้องติดตาม', sub: 'ระบบคัดจากคะแนนที่ขาด การขาดเรียน และเหตุผิดปกติในการสอบ พร้อมบันทึกการติดตาม', actions: `<button class="btn btn-primary" id="add">${ic('plus')}เพิ่มบันทึก</button>` }) +
        `<div class="flex mb"><div class="seg"><a class="btn btn-sm ${tab === 'risk' ? 'btn-primary' : 'btn-ghost'}" style="border:0" href="#/followups?t=risk">ควรติดตาม (${risk.length})</a><a class="btn btn-sm ${tab === 'log' ? 'btn-primary' : 'btn-ghost'}" style="border:0" href="#/followups?t=log">บันทึกการติดตาม (${openN} เปิดอยู่)</a></div></div>` +
        (tab === 'risk' ? `<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>รหัส</th><th>ชื่อ–นามสกุล</th><th>รายวิชา</th><th>เหตุผล</th><th>บันทึกล่าสุด</th><th class="num">ดำเนินการ</th></tr></thead><tbody>${risk.map(r => { const last = (D().followups[r.s.id] || [])[0]; return `<tr><td class="mono">${r.s.id}</td><td>${esc(r.s.name)}</td><td class="small">${esc(r.c.code)} · ${esc(r.c.section)}</td><td>${r.reasons.map(x => `<span class="badge ${/ขาดเรียน|ผิดปกติ/.test(x) ? 'b-bad' : 'b-warn'}">${esc(x)}</span>`).join(' ')}</td><td class="small muted-text">${last ? fmtDate(last.at) + ' · ' + esc(last.text.slice(0, 30)) : '–'}</td><td class="actions-cell"><a class="btn btn-ghost btn-sm" href="#/course/${r.c.id}/student/${r.s.id}">ข้อมูล 360°</a><button class="btn btn-soft btn-sm" data-note="${r.s.id}|${r.c.id}">บันทึก</button></td></tr>`; }).join('') || `<tr><td colspan="6"><div class="empty">${ic('checkCircle')}<p>ไม่มีนักศึกษาที่ต้องติดตาม</p></div></td></tr>`}</tbody></table></div></section>`
          : `<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>วันที่</th><th>นักศึกษา</th><th>บันทึก</th><th>ผู้บันทึก</th><th>สถานะ</th><th class="num"></th></tr></thead><tbody>${notes.map(x => `<tr><td class="small mono">${fmtDT(x.n.at)}</td><td><span class="mono small muted-text">${x.sid}</span> ${esc(sname(x.sid))}</td><td class="wrap">${esc(x.n.text)}</td><td class="small">${esc(x.n.by)}</td><td>${(x.n.status || 'open') === 'open' ? '<span class="badge b-warn">กำลังติดตาม</span>' : '<span class="badge b-ok">เสร็จสิ้น</span>'}</td><td class="actions-cell"><button class="btn btn-ghost btn-sm" data-tog="${x.sid}|${x.i}">${(x.n.status || 'open') === 'open' ? 'ปิดเรื่อง' : 'เปิดอีกครั้ง'}</button></td></tr>`).join('') || '<tr><td colspan="6" class="empty">ยังไม่มีบันทึก</td></tr>'}</tbody></table></div></section>`);
      $('#add').onclick = () => noteForm('', '', draw);
      $$('[data-note]').forEach(b => b.onclick = () => { const [sid, cid] = b.dataset.note.split('|'); noteForm(sid, cid, draw); });
      $$('[data-tog]').forEach(b => b.onclick = () => { const [sid, i] = b.dataset.tog.split('|'); const n = D().followups[sid][+i]; n.status = (n.status || 'open') === 'open' ? 'done' : 'open'; save(); draw(); });
    };
    draw();
  }, { nav: '/followups', crumbs: () => '<b>นักศึกษาที่ต้องติดตาม</b>' });
  function noteForm(sid, cid, done) {
    modal({ title: 'บันทึกการติดตาม', body: `<div class="field"><label>รหัสนักศึกษา</label><input class="input" id="sid" value="${esc(sid)}" ${sid ? 'readonly' : ''}><div class="help" id="nm">${sid ? esc(sname(sid)) : ''}</div></div><div class="field"><label>บันทึก</label><textarea class="input" id="tx" placeholder="เช่น โทรติดตามงานที่ค้าง นัดพบวันพุธ"></textarea></div><div class="error-text" id="err"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก</button>`,
      onMount: (el, close) => { $('#sid', el).oninput = (e) => $('#nm', el).textContent = student(e.target.value.trim())?.name || 'ไม่พบรหัสนี้';
        $('#ok', el).onclick = () => { const id = $('#sid', el).value.trim(); const tx = $('#tx', el).value.trim(); if (!student(id)) { $('#err', el).textContent = 'ไม่พบรหัสนักศึกษา'; return; } if (!tx) { $('#err', el).textContent = 'กรุณากรอกบันทึก'; return; }
          (D().followups[id] = D().followups[id] || []).unshift({ text: tx, at: new Date().toISOString(), by: me().name, status: 'open' }); save(); close(); toast('บันทึกแล้ว'); done(); }; } });
  }

  /* ---------- 3) คัดลอกและเก็บถาวรหัวข้อการประเมิน ---------- */
  window.SC.copyAssign = (c, done) => {
    const src = myCourses().filter(x => x.id !== c.id);
    modal({ title: 'คัดลอกหัวข้อการประเมินจากวิชา/กลุ่มอื่น', wide: true, body: `<div class="field"><label>คัดลอกจาก</label><select class="input" id="src">${src.map(x => `<option value="${x.id}">${esc(x.code)} ${esc(x.name)} · กลุ่ม ${esc(x.section)} · ${esc(x.term)}</option>`).join('')}</select></div><div id="list"></div><div class="note mt">ปลายทาง: <b>${esc(c.code)} กลุ่ม ${esc(c.section)}</b> · คัดลอกเฉพาะโครงสร้างงาน (ชื่อ ประเภท คะแนนเต็ม น้ำหนัก รูปแบบส่ง โจทย์) ไม่คัดลอกงานที่ส่งและคะแนน · กำหนดส่งจะเลื่อนตามวันเริ่มภาคของวิชาปลายทาง</div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">คัดลอกที่เลือก</button>`,
      onMount: (el, close) => {
        const drawList = () => { const s = $('#src', el).value; const mine = new Set(courseAssign(c.id).map(a => a.title));
          $('#list', el).innerHTML = `<div class="table-wrap" style="max-height:300px;border:1px solid var(--line);border-radius:10px"><table class="tbl"><thead><tr><th style="width:36px"></th><th>หัวข้อ</th><th>ประเภท</th><th class="num">เต็ม</th><th class="num">น้ำหนัก</th><th>หมายเหตุ</th></tr></thead><tbody>${courseAssign(s).map(a => `<tr><td><input type="checkbox" data-a="${a.id}" ${mine.has(a.title) ? '' : 'checked'}></td><td>${esc(a.title)}</td><td class="small">${a.type === 'group' ? 'กลุ่ม' : 'เดี่ยว'}</td><td class="num mono">${a.max}</td><td class="num mono">${a.weight}%</td><td class="small">${mine.has(a.title) ? '<span class="badge b-warn">มีชื่อซ้ำในวิชานี้</span>' : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">วิชานี้ยังไม่มีหัวข้อ</td></tr>'}</tbody></table></div>`; };
        $('#src', el).onchange = drawList; if (src.length) drawList(); else $('#list', el).innerHTML = '<div class="empty">ไม่มีรายวิชาอื่นให้คัดลอก</div>';
        $('#ok', el).onclick = () => { const s = course($('#src', el).value); const picks = $$('[data-a]:checked', el).map(x => D().assignments.find(a => a.id === x.dataset.a)); if (!picks.length) { toast('กรุณาเลือกอย่างน้อย 1 หัวข้อ', 'err'); return; }
          const shift = daysBetween(s.start, c.start); let order = courseAssign(c.id, true).length;
          picks.forEach(a => { const d = new Date(a.due + 'T00:00'); d.setDate(d.getDate() + shift); const id = uid('a'); D().assignments.push({ ...JSON.parse(JSON.stringify(a)), id, courseId: c.id, order: order++, archived: false, due: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }); D().subs[id] = {}; D().scores[id] = {}; D().notes[id] = {}; });
          save(); close(); toast(`คัดลอก ${picks.length} หัวข้อแล้ว`); done(); };
      } });
  };
  window.SC.archiveList = (c, done) => {
    const draw = (el) => { const xs = courseAssign(c.id, true).filter(a => a.archived);
      $('.modal-body', el).innerHTML = xs.length ? `<p class="small muted-text mb">หัวข้อที่เก็บถาวรจะไม่แสดงในตารางคะแนนและไม่นับในรายงานเกรด ข้อมูลคะแนนเดิมยังเก็บไว้</p><ul class="list" style="border:1px solid var(--line);border-radius:10px">${xs.map(a => `<li><div class="grow"><div class="t">${esc(a.title)}</div><div class="s">เต็ม ${a.max} · น้ำหนัก ${a.weight}% · คะแนนที่บันทึก ${Object.values(D().scores[a.id] || {}).filter(v => v != null).length} รายการ</div></div><button class="btn btn-soft btn-sm" data-res="${a.id}">นำกลับมาใช้</button></li>`).join('')}</ul>` : `<div class="empty">${ic('folder')}<p>ไม่มีรายการเก็บถาวร</p></div>`;
      $$('[data-res]', el).forEach(b => b.onclick = () => { D().assignments.find(a => a.id === b.dataset.res).archived = false; save(); draw(el); done(); toast('นำกลับมาใช้แล้ว'); }); };
    modal({ title: 'รายการเก็บถาวร', body: '', foot: '<button class="btn btn-primary" data-close>ปิด</button>', onMount: (el) => draw(el) });
  };

  /* ---------- 4) แก้ไขข้อมูลนักศึกษา / ล้างรายชื่อ ---------- */
  window.SC.editStudent = (sid, done) => {
    const s = student(sid);
    modal({ title: 'แก้ไขข้อมูลนักศึกษา', body: `<div class="field"><label>รหัสนักศึกษา</label><input class="input mono" value="${esc(s.id)}" disabled><div class="help">รหัสใช้อ้างอิงคะแนนและการส่งงาน จึงแก้ไขไม่ได้</div></div><div class="field"><label>ชื่อ–นามสกุล</label><input class="input" id="nm" value="${esc(s.name)}"></div><div class="row-2"><div class="field"><label>อีเมล</label><input class="input" type="email" id="em" value="${esc(s.email)}"></div><div class="field"><label>เบอร์โทร</label><input class="input" id="ph" value="${esc(s.phone || '')}" inputmode="tel"></div></div><div class="error-text" id="err"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก</button>`,
      onMount: (el, close) => $('#ok', el).onclick = () => { const nm = $('#nm', el).value.trim(), em = $('#em', el).value.trim(), ph = $('#ph', el).value.trim(); if (nm.length < 3) { $('#err', el).textContent = 'กรุณากรอกชื่อ–นามสกุล'; return; } if (em && !/^\S+@\S+\.\S+$/.test(em)) { $('#err', el).textContent = 'รูปแบบอีเมลไม่ถูกต้อง'; return; } if (ph && !/^[0-9+\-\s]{9,15}$/.test(ph)) { $('#err', el).textContent = 'รูปแบบเบอร์โทรไม่ถูกต้อง'; return; }
        Object.assign(s, { name: nm, email: em, phone: ph }); save(); close(); toast('บันทึกข้อมูลแล้ว'); done(); } });
  };
  window.SC.clearRoster = async (c, done) => {
    const n = D().enroll[c.id].length; if (!n) { toast('รายวิชานี้ยังไม่มีรายชื่อ', 'err'); return; }
    modal({ title: 'ล้างรายชื่อนักศึกษา', body: `<p>นำนักศึกษา <b>${n} คน</b> ออกจาก ${esc(c.code)} กลุ่ม ${esc(c.section)} และล้างกลุ่มงานทั้งหมด</p><div class="note warn mt">คะแนน งานที่ส่ง และผลเช็กชื่อเดิมยังเก็บไว้ ถ้านำเข้ารายชื่อเดิมกลับมา ข้อมูลจะกลับมาแสดง</div><div class="field mt"><label>พิมพ์รหัสวิชา <b>${esc(c.code)}</b> เพื่อยืนยัน</label><input class="input" id="cf"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-danger" id="ok" disabled>ล้างรายชื่อ</button>`,
      onMount: (el, close) => { $('#cf', el).oninput = (e) => $('#ok', el).disabled = e.target.value.trim().toUpperCase() !== c.code.toUpperCase();
        $('#ok', el).onclick = () => { D().enroll[c.id] = []; D().groups[c.id] = []; save(); close(); toast(`ล้างรายชื่อ ${n} คนแล้ว`); done(); }; } });
  };

  /* ---------- 5) ตั้งค่า ---------- */
  window.SC.settingsPage = (v) => {
    const u = me(); const pf = D().prefs; const isAdmin = u.role === 'admin'; const stf = D().staff.find(x => x.id === u.id) || u;
    v.innerHTML = pageHead({ eyebrow: 'Settings', title: 'ตั้งค่า', sub: 'ข้อมูลส่วนตัว การแสดงผล และสิทธิ์ผู้ใช้', actions: `<button class="btn btn-primary" id="savePf">${ic('check')}บันทึกการตั้งค่าการแสดงผล</button>` }) + `<div class="grid g2">
      <section class="card card-pad"><h3 class="mb">ข้อมูลส่วนตัว</h3><div class="field"><label for="dn">ชื่อ–นามสกุล (แสดงในระบบ)</label><input class="input" id="dn" value="${esc(stf.name)}"></div><div class="row-2"><div class="field"><label for="em">อีเมล</label><input class="input" type="email" id="em" value="${esc(stf.email || '')}" placeholder="name@spu.ac.th"></div><div class="field"><label for="ph">เบอร์โทร</label><input class="input" id="ph" inputmode="tel" value="${esc(stf.phone || '')}"></div></div><div class="field"><label for="dp">สังกัด / คณะ</label><input class="input" id="dp" value="${esc(stf.dept || '')}" placeholder="เช่น คณะบริหารธุรกิจ"></div><div class="row-2"><div class="field"><label for="myId">รหัสพนักงาน (ใช้เข้าสู่ระบบ)</label><input class="input mono" id="myId" value="${esc(u.id)}" style="text-transform:uppercase"></div><div class="field"><label>บทบาท</label><input class="input" value="${isAdmin ? 'ผู้ดูแลระบบ' : 'อาจารย์'}" disabled></div></div><div class="help mb">เปลี่ยนรหัสพนักงานต้องยืนยันด้วย PIN ปัจจุบัน และครั้งต่อไปให้เข้าสู่ระบบด้วยรหัสใหม่ · บทบาทแก้ได้โดยผู้ดูแลระบบ</div><div class="flex" style="gap:8px;flex-wrap:wrap"><button class="btn btn-primary" id="saveMe">${ic('check')}บันทึกข้อมูลส่วนตัว</button><button class="btn btn-ghost" id="chPin">${ic('lock')}เปลี่ยน PIN</button></div></section>
      <section class="card card-pad"><h3 class="mb">การแสดงผลและการแจ้งเตือน</h3><div class="field"><label>รูปแบบปี</label><select class="input" id="df"><option value="th" ${pf.dateFmt !== 'intl' ? 'selected' : ''}>พ.ศ. แบบไทย (4 ธ.ค. 69)</option><option value="intl" ${pf.dateFmt === 'intl' ? 'selected' : ''}>ค.ศ. แบบสากล (4 ธ.ค. 2026)</option></select></div><label class="flex mt-s" style="align-items:flex-start"><input type="checkbox" id="nt" ${pf.notifyMissing ? 'checked' : ''} style="margin-top:5px"><span><b style="font-weight:500">แจ้งเตือนคะแนนไม่ครบ</b><br><span class="small muted-text">แสดงแถบเตือนที่หน้าหลักเมื่อมีงานที่เลยกำหนดแต่คะแนนยังไม่ครบ ช่วยติดตามก่อนสรุปเกรด</span></span></label>
        <h3 class="mt mb">การยืนยันตัวตนนักศึกษา</h3><div class="field"><select class="input" ${!isAdmin ? 'disabled' : ''}><option>รหัสนักศึกษา + ยืนยันชื่อ (ใช้อยู่)</option><option disabled>OTP อีเมลมหาวิทยาลัย + PIN (รอการตั้งค่าอีเมล)</option></select><div class="help">โหมด OTP เปิดได้หลังยืนยันโดเมนอีเมลและการส่งจริงผ่านแล้ว</div></div></section>
      ${isAdmin ? `<section class="card span2"><div class="card-head">${ic('users')}<h3>สิทธิ์ผู้ดูแลและผู้สอน</h3><button class="btn btn-ghost btn-sm" id="tpl">${ic('download')}ดาวน์โหลดแม่แบบ</button><button class="btn btn-ghost btn-sm" id="impAcc">${ic('upload')}นำเข้าบัญชี</button><button class="btn btn-ghost btn-sm" id="expAcc">${ic('download')}ส่งออกรายชื่อ</button><button class="btn btn-primary btn-sm" id="addAcc">${ic('plus')}เพิ่มบัญชี</button></div><div class="table-wrap"><table class="tbl"><thead><tr><th>รหัสพนักงาน</th><th>ชื่อ</th><th>บทบาท</th><th>รายวิชาที่ได้รับมอบหมาย</th><th>PIN</th><th class="num">จัดการ</th></tr></thead><tbody>${D().staff.map(s => `<tr><td class="mono">${esc(s.id)}</td><td>${esc(s.name)}${s.email || s.dept ? `<div class="small muted-text">${esc([s.dept, s.email].filter(Boolean).join(' · '))}</div>` : ''}</td><td>${s.role === 'admin' ? '<span class="badge b-blue">ผู้ดูแลระบบ</span>' : '<span class="badge b-grey">อาจารย์</span>'}</td><td class="small wrap">${s.courses.map(id => course(id)?.code).filter(Boolean).join(', ') || '–'}</td><td>${s.pinHash ? '<span class="badge b-ok">ตั้งแล้ว</span>' : '<span class="badge b-warn">ค่าเริ่มต้น</span>'}</td><td class="actions-cell"><button class="btn btn-ghost btn-sm" data-acc="${esc(s.id)}">แก้ไขข้อมูล</button><button class="btn btn-ghost btn-sm" data-pin="${esc(s.id)}">ตั้ง/รีเซ็ต PIN</button></td></tr>`).join('')}</tbody></table></div></section>` : ''}
      <section class="card card-pad span2"><div class="flex" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><div><h3>ประวัติการเปลี่ยนแปลงคะแนน</h3><p class="muted-text small mt-s">ดูว่าใครแก้คะแนนของใคร เมื่อไร จากค่าเท่าไรเป็นเท่าไร</p></div><a class="btn btn-soft" href="#/settings/audit">${ic('clock')}เปิดประวัติคะแนน</a></div></section>
      <section class="card card-pad span2"><h3>ข้อมูลตัวอย่าง</h3><p class="muted-text small mt-s">เว็บต้นแบบนี้เก็บข้อมูลไว้ในเบราว์เซอร์ (localStorage) กดปุ่มด้านล่างเพื่อล้างการเปลี่ยนแปลงและเริ่มจากข้อมูลตัวอย่างใหม่</p><button class="btn btn-danger mt-s" id="resetData">${ic('trash')}รีเซ็ตข้อมูลตัวอย่าง</button></section></div>`;
    const saveAll = () => { const nm = $('#dn').value.trim(), em = $('#em').value.trim(), ph = $('#ph').value.trim();
      if (nm.length < 3) { toast('กรุณากรอกชื่อ–นามสกุล', 'err'); $('#dn').focus(); return; }
      if (em && !/^\S+@\S+\.\S+$/.test(em)) { toast('รูปแบบอีเมลไม่ถูกต้อง', 'err'); $('#em').focus(); return; }
      if (ph && !/^[0-9+\-\s]{9,15}$/.test(ph)) { toast('รูปแบบเบอร์โทรไม่ถูกต้อง', 'err'); $('#ph').focus(); return; }
      const newId = $('#myId').value.trim().toUpperCase();
      if (newId !== stf.id) {
        if (!/^([A-Z]\d{3,8}|\d{4,10})$/.test(newId)) { toast('รหัสพนักงานต้องเป็นตัวเลข 4–10 หลัก หรือตัวอักษร 1 ตัวตามด้วยตัวเลข เช่น 6950175 หรือ T2001', 'err'); $('#myId').focus(); return; }
        if (D().staff.some(x => x !== stf && x.id === newId)) { toast('มีรหัสพนักงานนี้ในระบบแล้ว', 'err'); $('#myId').focus(); return; }
        return confirmId(newId);
      }
      Object.assign(stf, { name: nm, email: em, phone: ph, dept: $('#dp').value.trim() }); Object.assign(pf, { dateFmt: $('#df').value, notifyMissing: $('#nt').checked });
      sessionStorage.setItem('spu-sc-session', JSON.stringify(stf)); save(); toast('บันทึกข้อมูลแล้ว'); document.querySelector('#root').innerHTML = ''; render(); };
    const confirmId = (newId) => modal({ title: 'ยืนยันการเปลี่ยนรหัสพนักงาน', body: `<p>เปลี่ยนรหัสจาก <b class="mono">${esc(stf.id)}</b> เป็น <b class="mono">${esc(newId)}</b></p><p class="small muted-text mt-s">ครั้งต่อไปให้เข้าสู่ระบบด้วยรหัสใหม่ PIN เดิมยังใช้ได้</p><div class="field mt"><label for="cpin">PIN ปัจจุบัน</label><input class="input pin-input" id="cpin" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"></div><div class="error-text" id="err"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">ยืนยันเปลี่ยนรหัส</button>`,
      onMount: (el, close) => { $('#cpin', el).focus(); $('#ok', el).onclick = async () => { const pin = $('#cpin', el).value;
        const ok = stf.pinHash ? (await hashPin(stf.pinId || stf.id, pin)) === stf.pinHash : pin === '123456'; if (!ok) { $('#err', el).textContent = 'PIN ไม่ถูกต้อง'; return; }
        if (stf.pinHash) stf.pinHash = await hashPin(newId, pin); delete stf.pinId; stf.id = newId; close(); $('#myId').value = newId; toast(`เปลี่ยนรหัสพนักงานเป็น ${newId} แล้ว`); saveAll(); }; } });
    $('#savePf').onclick = saveAll; $('#saveMe').onclick = saveAll;
    $('#chPin').onclick = () => pinForm(u.id, true);
    $('#resetData').onclick = async () => { if (await confirmBox('รีเซ็ตข้อมูล', 'ข้อมูลที่แก้ไขทั้งหมดในเบราว์เซอร์นี้จะถูกแทนด้วยข้อมูลตัวอย่าง ต้องการดำเนินการต่อหรือไม่', 'รีเซ็ต')) window.resetDB(); };
    if (!isAdmin) return;
    $('#addAcc').onclick = () => accForm(null);
    $$('[data-acc]').forEach(b => b.onclick = () => accForm(D().staff.find(s => s.id === b.dataset.acc)));
    $$('[data-pin]').forEach(b => b.onclick = () => pinForm(b.dataset.pin, false));
    $('#tpl').onclick = () => exportRows('staff-template', [['รหัสพนักงาน', 'ชื่อ-นามสกุล', 'บทบาท (teacher/admin)', 'รหัสวิชาที่สอน (คั่นด้วย ;)'], ['T2001', 'อ.ตัวอย่าง ใจดี', 'teacher', 'BUS101;MKT205']], 'csv');
    $('#expAcc').onclick = () => exportRows('staff-accounts', [['รหัสพนักงาน', 'ชื่อ-นามสกุล', 'บทบาท', 'รายวิชา'], ...D().staff.map(s => [s.id, s.name, s.role, s.courses.map(id => course(id)?.code).join(';')])], 'xls');
    $('#impAcc').onclick = () => modal({ title: 'นำเข้าบัญชีบุคลากร', wide: true, body: `<div class="field"><label>ไฟล์ CSV ตามแม่แบบ</label><input class="input" type="file" id="f" accept=".csv,.txt"></div><div id="pv"></div>`, foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok" disabled>นำเข้า</button>`,
      onMount: (el, close) => { let good = [];
        $('#f', el).onchange = (e) => e.target.files[0]?.text().then(t => { const rows = parseCSV(t); if (rows.length && !/^[A-Z]?\d/i.test(rows[0][0])) rows.shift(); const seen = new Set(); good = [];
          const res = rows.map(r => { const id = (r[0] || '').trim().toUpperCase(); const role = (r[2] || 'teacher').trim().toLowerCase(); let why = ''; if (!/^([A-Z]\d{3,8}|\d{4,10})$/.test(id)) why = 'รหัสไม่ถูกต้อง'; else if (!r[1]) why = 'ไม่มีชื่อ'; else if (!['teacher', 'admin'].includes(role)) why = 'บทบาทไม่ถูกต้อง'; else if (seen.has(id)) why = 'ซ้ำในไฟล์';
            const codes = (r[3] || '').split(';').map(x => x.trim()).filter(Boolean); const cids = D().courses.filter(c => codes.includes(c.code)).map(c => c.id); seen.add(id); const exists = D().staff.some(s => s.id === id); if (!why) good.push({ id, name: r[1].trim(), role, courses: cids }); return { id, name: r[1] || '', why, exists }; });
          $('#pv', el).innerHTML = `<div class="table-wrap" style="max-height:260px"><table class="tbl"><thead><tr><th>รหัส</th><th>ชื่อ</th><th>ผล</th></tr></thead><tbody>${res.map(x => `<tr><td class="mono">${esc(x.id)}</td><td>${esc(x.name)}</td><td>${x.why ? `<span class="badge b-bad">${x.why}</span>` : x.exists ? '<span class="badge b-blue">อัปเดตบัญชีเดิม</span>' : '<span class="badge b-ok">เพิ่มใหม่</span>'}</td></tr>`).join('')}</tbody></table></div>`; $('#ok', el).disabled = !good.length; });
        $('#ok', el).onclick = () => { good.forEach(g => { const ex = D().staff.find(s => s.id === g.id); if (ex) Object.assign(ex, { name: g.name, role: g.role, courses: g.courses }); else D().staff.push(g); }); save(); close(); toast(`นำเข้า ${good.length} บัญชี`); render(); }; } });
  };
  route('/settings', (v) => window.SC.settingsPage(v), { nav: '/settings', crumbs: () => '<b>ตั้งค่า</b>' });

  function accForm(s) {
    const isNew = !s; s = s || { id: '', name: '', role: 'teacher', courses: [] };
    modal({ title: isNew ? 'เพิ่มบัญชีบุคลากร' : 'แก้ไขข้อมูล ' + s.name, body: `<div class="row-2"><div class="field"><label>รหัสพนักงาน</label><input class="input mono" id="id" value="${esc(s.id)}" placeholder="T2001" style="text-transform:uppercase">${isNew ? '' : '<div class="help">เปลี่ยนรหัสแล้ว PIN ของบัญชีนี้จะกลับเป็นค่าเริ่มต้น 123456</div>'}</div><div class="field"><label>บทบาท</label><select class="input" id="rl"><option value="teacher" ${s.role === 'teacher' ? 'selected' : ''}>อาจารย์</option><option value="admin" ${s.role === 'admin' ? 'selected' : ''}>ผู้ดูแลระบบ</option></select></div></div><div class="field"><label>ชื่อ–นามสกุล</label><input class="input" id="nm" value="${esc(s.name)}"></div><div class="row-2"><div class="field"><label>อีเมล</label><input class="input" type="email" id="aem" value="${esc(s.email || '')}" placeholder="name@spu.ac.th"></div><div class="field"><label>เบอร์โทร</label><input class="input" id="aph" inputmode="tel" value="${esc(s.phone || '')}"></div></div><div class="field"><label>สังกัด / คณะ</label><input class="input" id="adp" value="${esc(s.dept || '')}"></div><div class="field"><label>รายวิชาที่ได้รับมอบหมาย</label><div class="chips">${D().courses.map(c => `<label class="chip flex" style="cursor:pointer"><input type="checkbox" data-c="${c.id}" ${s.courses.includes(c.id) ? 'checked' : ''}> ${esc(c.code)} · ${esc(c.section)}</label>`).join('')}</div><div class="help">อาจารย์เห็นเฉพาะรายวิชาที่ได้รับมอบหมาย</div></div><div class="error-text" id="err"></div>`,
      foot: `${!isNew && s.id !== me().id ? `<button class="btn btn-danger" id="del">${ic('trash')}ลบบัญชี</button><span class="grow"></span>` : ''}<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก</button>`,
      onMount: (el, close) => { $('#ok', el).onclick = () => { const id = $('#id', el).value.trim().toUpperCase(); const nm = $('#nm', el).value.trim(); if (!/^([A-Z]\d{3,8}|\d{4,10})$/.test(id)) { $('#err', el).textContent = 'รหัสพนักงานต้องเป็นตัวเลข 4–10 หลัก หรือตัวอักษร 1 ตัวตามด้วยตัวเลข เช่น 6950175'; return; } if (D().staff.some(x => x !== s && x.id === id)) { $('#err', el).textContent = 'มีรหัสนี้แล้ว'; return; } if (!nm) { $('#err', el).textContent = 'กรุณากรอกชื่อ'; return; }
        if (!isNew && s.id === me().id && $('#rl', el).value !== 'admin' && !D().staff.some(x => x !== s && x.role === 'admin')) { $('#err', el).textContent = 'ต้องมีผู้ดูแลระบบอย่างน้อย 1 คน'; return; }
        const aem = $('#aem', el).value.trim(); if (aem && !/^\S+@\S+\.\S+$/.test(aem)) { $('#err', el).textContent = 'รูปแบบอีเมลไม่ถูกต้อง'; return; }
        const wasMe = !isNew && s.id === me().id; const idChanged = !isNew && id !== s.id;
        if (idChanged) { s.id = id; delete s.pinHash; delete s.pinId; }
        Object.assign(s, { name: nm, email: aem, phone: $('#aph', el).value.trim(), dept: $('#adp', el).value.trim(), role: $('#rl', el).value, courses: $$('[data-c]:checked', el).map(x => x.dataset.c) }); if (isNew) { s.id = id; D().staff.push(s); } save(); close(); if (wasMe || s.id === me().id) sessionStorage.setItem('spu-sc-session', JSON.stringify(s)); toast(isNew ? 'เพิ่มบัญชีแล้ว (PIN เริ่มต้น 123456)' : idChanged ? `เปลี่ยนรหัสเป็น ${id} แล้ว · PIN กลับเป็น 123456` : 'บันทึกข้อมูลแล้ว'); document.querySelector('#root').innerHTML = ''; render(); };
        if ($('#del', el)) $('#del', el).onclick = async () => { close(); if (await confirmBox('ลบบัญชี', `ลบบัญชี ${esc(s.name)} (${esc(s.id)}) ออกจากระบบ`, 'ลบบัญชี')) { D().staff = D().staff.filter(x => x !== s); save(); render(); } }; } });
  }
  function pinForm(id, self) {
    modal({ title: self ? 'เปลี่ยน PIN' : 'ตั้ง/รีเซ็ต PIN · ' + id, body: `${self ? '<div class="field"><label>PIN ปัจจุบัน</label><input class="input pin-input" type="password" inputmode="numeric" maxlength="6" id="p0"></div>' : '<div class="note mb">ผู้ใช้ควรเปลี่ยน PIN เองหลังเข้าสู่ระบบครั้งถัดไป</div>'}<div class="field"><label>PIN ใหม่ 6 หลัก</label><input class="input pin-input" type="password" inputmode="numeric" maxlength="6" id="p1"></div><div class="field"><label>ยืนยัน PIN ใหม่</label><input class="input pin-input" type="password" inputmode="numeric" maxlength="6" id="p2"></div><div class="error-text" id="err"></div><p class="small muted-text">ต้นแบบนี้เก็บ PIN แบบ hash ในเบราว์เซอร์ ระบบจริงต้องตรวจที่ Server</p>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก PIN ใหม่</button>`,
      onMount: (el, close) => $('#ok', el).onclick = async () => { const s = D().staff.find(x => x.id === id); const p1 = $('#p1', el).value, p2 = $('#p2', el).value;
        if (self) { const p0 = $('#p0', el).value; const ok = s.pinHash ? (await hashPin(s.pinId || id, p0)) === s.pinHash : p0 === '123456'; if (!ok) { $('#err', el).textContent = 'PIN ปัจจุบันไม่ถูกต้อง'; return; } }
        if (!/^\d{6}$/.test(p1)) { $('#err', el).textContent = 'PIN ต้องเป็นตัวเลข 6 หลัก'; return; } if (/^(\d)\1{5}$/.test(p1) || '0123456789'.includes(p1) || '9876543210'.includes(p1)) { $('#err', el).textContent = 'PIN เดาง่ายเกินไป (เลขซ้ำหรือเรียงกัน)'; return; } if (p1 !== p2) { $('#err', el).textContent = 'PIN ใหม่ทั้งสองช่องไม่ตรงกัน'; return; }
        s.pinHash = await hashPin(id, p1); delete s.pinId; save(); close(); toast('บันทึก PIN ใหม่แล้ว'); render(); } });
  }

  /* ---------- แถบเตือนคะแนนไม่ครบที่หน้าหลัก ---------- */
  let mbT; new MutationObserver(() => { clearTimeout(mbT); mbT = setTimeout(missingBanner, 30); }).observe(document.getElementById('root') || document.body, { childList: true, subtree: true });
  function missingBanner() {
    const h = location.hash.slice(1) || '/'; if (h !== '/' || !D().prefs?.notifyMissing || !$('#view') || $('#missBanner')) return;
    const n = taskRows().filter(r => r.st === 'overdue').length; if (!n) return;
    const head = $$('#view .card-head').find(h => h.querySelector('h3')?.textContent.trim() === 'งานที่ต้องดำเนินการ'); if (!head) return;
    head.insertAdjacentHTML('afterend', `<a class="miss-row" id="missBanner" href="#/todo?f=overdue">${ic('info')}<span class="grow">มี <b>${n}</b> งานที่เลยกำหนดส่งแล้วแต่คะแนนยังไม่ครบ</span><span class="small">ดูรายการ ›</span></a>`);
  }

  /* ---------- 6) Live Wall และนาฬิกาจับเวลาสอบ ---------- */
  const cr = (t) => () => `<a href="#/tools/classroom">กิจกรรมในชั้นเรียน</a> / <b>${t}</b>`;
  route('/tools/livewall', (v) => {
    const msgs = [{ n: 'ภูมิพัฒน์', t: 'ชอบกรณีศึกษาวันนี้มากครับ', at: Date.now() - 120000, hide: false }, { n: 'ณัฐธิดา', t: 'อยากให้ยกตัวอย่างธุรกิจ SME เพิ่ม', at: Date.now() - 60000, hide: false }, { n: 'ไม่ระบุชื่อ', t: 'สไลด์หน้า 12 ดูไม่ชัด', at: Date.now() - 30000, hide: false }];
    let open = true, mod = true; const COL = ['#2563C9', '#0E7490', '#4338CA', '#0F766E', '#B45309', '#BE185D'];
    v.innerHTML = pageHead({ title: 'แชตสด (Live Wall)', sub: 'นักศึกษาส่งข้อความขึ้นจอสด ผู้สอนซ่อนข้อความที่ไม่เหมาะสมได้', back: '/tools/classroom', actions: `<button class="btn btn-ghost" id="qr">${ic('qr')}แบ่งปันทางเข้า</button><button class="btn btn-ghost" id="fs">เต็มจอ</button><button class="btn btn-primary" id="tog">ปิดรับข้อความ</button>` }) +
      `<div class="grid g3"><section class="card span2 live-wall" id="wall"><div class="card-head">${ic('wall')}<h3>ข้อความบนจอ</h3><span class="badge b-blue" id="cnt"></span></div><div class="lw-feed" id="feed"></div></section><section class="card card-pad"><h3 class="mb">ทดลองส่งข้อความ</h3><form id="mf"><div class="field"><label>ชื่อ (เว้นว่างได้)</label><input class="input" id="n" maxlength="20"></div><div class="field"><label>ข้อความ</label><textarea class="input" id="t" maxlength="140" style="min-height:80px"></textarea><div class="help"><span id="len">0</span>/140</div></div><button class="btn btn-primary" style="width:100%">ส่งขึ้นจอ</button></form><label class="flex small mt"><input type="checkbox" id="mod" checked> กรองคำไม่สุภาพอัตโนมัติ</label><p class="small muted-text mt-s" id="st">กำลังรับข้อความ</p><button class="btn btn-ghost btn-sm mt-s" id="clr">ล้างทั้งหมด</button></section></div>`;
    const BAD = /(โง่|ควาย|เหี้ย|สัส|fuck|shit)/i;
    const draw = () => { const show = msgs.filter(m => !m.hide); $('#cnt').textContent = `${show.length} ข้อความ`; $('#feed').innerHTML = msgs.slice().reverse().map((m, i) => `<div class="lw-msg ${m.hide ? 'is-hidden' : ''}" style="--c:${COL[m.n.length % COL.length]}"><div class="flex" style="justify-content:space-between"><b>${esc(m.n)}</b><span class="small muted-text">${fmtTime(new Date(m.at).toISOString())}</span></div><p>${esc(m.t)}</p><button class="icon-btn" data-h="${msgs.length - 1 - i}" title="${m.hide ? 'แสดง' : 'ซ่อน'}">${ic(m.hide ? 'eye' : 'x')}</button></div>`).join('') || '<div class="empty">ยังไม่มีข้อความ</div>';
      $$('[data-h]').forEach(b => b.onclick = () => { const m = msgs[+b.dataset.h]; m.hide = !m.hide; draw(); }); };
    $('#t').oninput = (e) => $('#len').textContent = e.target.value.length;
    $('#mf').onsubmit = (e) => { e.preventDefault(); if (!open) { toast('ปิดรับข้อความแล้ว', 'err'); return; } const t = $('#t').value.trim(); if (!t) return; msgs.push({ n: $('#n').value.trim() || 'ไม่ระบุชื่อ', t, at: Date.now(), hide: mod && BAD.test(t) }); if (mod && BAD.test(t)) toast('ข้อความถูกซ่อนเพราะมีคำไม่เหมาะสม', 'err'); $('#t').value = ''; $('#len').textContent = 0; draw(); };
    $('#mod').onchange = (e) => mod = e.target.checked;
    $('#tog').onclick = () => { open = !open; $('#tog').textContent = open ? 'ปิดรับข้อความ' : 'เปิดรับข้อความ'; $('#st').textContent = open ? 'กำลังรับข้อความ' : 'ปิดรับข้อความแล้ว'; };
    $('#clr').onclick = () => { msgs.length = 0; draw(); };
    $('#fs').onclick = () => $('#wall').requestFullscreen?.();
    $('#qr').onclick = () => window.SC.qrModal('แชตสด (Live Wall)', 'กิจกรรมสดในชั้นเรียน', '#/tools/livewall');
    draw();
  }, { nav: '/tools', crumbs: cr('แชตสด (Live Wall)') });

  route('/tools/examclock', (v) => {
    const pad = (n) => String(n).padStart(2, '0'); const now = new Date(); const st = `${pad(now.getHours())}:${pad(now.getMinutes())}`; const en = new Date(now.getTime() + 90 * 60000);
    v.innerHTML = pageHead({ title: 'นาฬิกาจับเวลาสอบ', sub: 'แสดงเวลาปัจจุบัน เวลาที่เหลือ และเวลาส่งงานแบบเต็มจอ', back: '/tools/classroom', actions: `<button class="btn btn-primary" id="fs">เต็มจอ</button>` }) +
      `<section class="card card-pad mb"><div class="grid g4" style="gap:14px;align-items:end"><div class="field" style="margin:0"><label>ชื่อการสอบ</label><input class="input" id="tt" value="สอบกลางภาค BUS101"></div><div class="field" style="margin:0"><label>เริ่ม</label><input class="input" type="time" id="s" value="${st}"></div><div class="field" style="margin:0"><label>สิ้นสุด / ส่งกระดาษ</label><input class="input" type="time" id="e" value="${pad(en.getHours())}:${pad(en.getMinutes())}"></div><div class="field" style="margin:0"><label>แจ้งเตือนก่อนหมดเวลา (นาที)</label><input class="input" type="number" id="w" value="15" min="1"></div></div></section>
      <section class="exam-clock" id="ec"><div class="ec-title" id="ecT"></div><div class="ec-now" id="ecN">--:--:--</div><div class="ec-grid"><div><span>เริ่ม</span><b id="ecS"></b></div><div><span>เหลือเวลา</span><b id="ecL"></b></div><div><span>สิ้นสุด</span><b id="ecE"></b></div></div><div class="progress ec-bar"><i id="ecB"></i></div><div class="ec-msg" id="ecM"></div></section>`;
    const tick = () => { if (!document.body.contains($('#ec'))) return clearInterval(tm); const d = new Date(); const ds = d.toISOString().slice(0, 10); const S = new Date(`${ds}T${$('#s').value || '00:00'}`), E = new Date(`${ds}T${$('#e').value || '00:00'}`); const warn = (+$('#w').value || 15) * 60000;
      $('#ecT').textContent = $('#tt').value; $('#ecN').textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; $('#ecS').textContent = $('#s').value + ' น.'; $('#ecE').textContent = $('#e').value + ' น.';
      const left = E - d, total = Math.max(1, E - S); const L = Math.max(0, left); $('#ecL').textContent = d < S ? 'ยังไม่เริ่ม' : `${pad(Math.floor(L / 3600000))}:${pad(Math.floor(L / 60000) % 60)}:${pad(Math.floor(L / 1000) % 60)}`;
      $('#ecB').style.width = Math.min(100, Math.max(0, (d - S) / total * 100)) + '%'; const ec = $('#ec'); ec.classList.toggle('warn', left > 0 && left <= warn); ec.classList.toggle('over', left <= 0);
      $('#ecM').textContent = d < S ? 'รอเริ่มสอบ' : left <= 0 ? 'หมดเวลา กรุณาวางปากกาและส่งกระดาษคำตอบ' : left <= warn ? `เหลือเวลาไม่ถึง ${Math.ceil(left / 60000)} นาที กรุณาตรวจทานคำตอบ` : 'ห้ามใช้อุปกรณ์สื่อสารระหว่างสอบ'; };
    const tm = setInterval(tick, 1000); tick(); ['tt', 's', 'e', 'w'].forEach(id => $('#' + id).oninput = tick);
    $('#fs').onclick = () => $('#ec').requestFullscreen?.();
  }, { nav: '/tools', crumbs: cr('นาฬิกาจับเวลาสอบ') });
})();
