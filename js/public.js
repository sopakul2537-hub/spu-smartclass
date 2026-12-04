/* หน้าสาธารณะสำหรับนักศึกษา: ส่งงานผ่าน QR เช็กชื่อ ลงทะเบียนกิจกรรม */
(function () {
  const { ic, $, $$, esc, fmtDate, fmtTime, fmtDT, nowLocal, toast, D, student, course, sname, courseAssign, groupOf, route, save } = window.SC;

  const frame = (head, sub, body) => `<div class="public"><div class="brand"><div class="brand-mark">SPU</div><div><div class="brand-name">SmartClass</div><div class="brand-sub">Sripatum University</div></div></div><div class="public-card"><div class="head"><h2>${head}</h2><p>${sub}</p></div><div class="body" id="pbody">${body || ''}</div></div><p class="small muted-text mt" style="text-align:center">ข้อมูลของคุณใช้เพื่อการเรียนการสอนในรายวิชานี้เท่านั้น</p></div>`;
  const steps = (i, n = 3) => `<div class="steps">${Array.from({ length: n }, (_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>`;
  const notFound = (root, t) => root.innerHTML = frame('ไม่พบหน้าที่ต้องการ', t, `<div class="empty">${ic('info')}<p>QR หรือลิงก์นี้อาจหมดอายุหรือถูกลบแล้ว กรุณาติดต่ออาจารย์ผู้สอน</p></div>`);

  // ขั้นตอนกรอกรหัส → ยืนยันชื่อ ใช้ร่วมกัน
  function identify(body, { allowed, stepsN, onConfirm, lookup }) {
    const s1 = () => {
      body.innerHTML = steps(0, stepsN) + `<form id="idf" novalidate><div class="field"><label for="sid">รหัสนักศึกษา</label><input class="input" id="sid" inputmode="numeric" autocomplete="off" placeholder="เช่น 66010001" style="font-size:18px;letter-spacing:.06em"><div class="error-text" id="err" role="alert"></div></div><button class="btn btn-primary btn-lg" style="width:100%">ถัดไป ${ic('arrowRight')}</button></form>`;
      $('#sid', body).focus();
      $('#idf', body).onsubmit = (e) => { e.preventDefault(); const id = $('#sid', body).value.replace(/\s/g, '');
        if (!/^\d{6,12}$/.test(id)) { $('#err', body).textContent = 'รหัสนักศึกษาต้องเป็นตัวเลข 6–12 หลัก'; return; }
        const who = lookup ? lookup(id) : (allowed.includes(id) ? student(id) : null);
        if (!who) { $('#err', body).textContent = 'ไม่พบรหัสนี้ในรายชื่อ ตรวจสอบรหัสอีกครั้งหรือติดต่ออาจารย์'; return; }
        s2(who); };
    };
    const s2 = (who) => {
      body.innerHTML = steps(1, stepsN) + `<p class="small muted-text mb">ตรวจสอบว่าชื่อด้านล่างเป็นของคุณ</p><div class="confirm-box"><div class="small muted-text mono">${esc(who.id)}</div><div class="big">${esc(who.name)}</div></div><div class="row"><button class="btn btn-ghost grow" id="no">ไม่ใช่ฉัน</button><button class="btn btn-primary grow" id="yes">${ic('check')}ใช่ ยืนยัน</button></div>`;
      $('#no', body).onclick = s1; $('#yes', body).onclick = () => onConfirm(who);
    };
    s1();
  }

  /* ---------- ส่งงาน: เปิดหัวข้อทั้งหมด ---------- */
  route('/s/:cid', (root, { cid }) => {
    const c = course(cid); if (!c) return notFound(root, '');
    const as = courseAssign(cid).filter(a => a.submitMode !== 'none');
    root.innerHTML = frame(esc(c.code) + ' ' + esc(c.name), `กลุ่ม ${esc(c.section)} · เลือกหัวข้อที่ต้องการส่งงาน`, `<ul class="list" style="margin:-8px -10px">${as.map(a => `<li><div class="icon-chip">${ic('clipboard')}</div><div class="grow"><div class="t">${esc(a.title)}</div><div class="s">กำหนดส่ง ${fmtDate(a.due)} · ${a.type === 'group' ? 'งานกลุ่ม' : 'งานเดี่ยว'}</div></div><a class="btn btn-soft btn-sm" href="#/s/${cid}/${a.id}">เปิด</a></li>`).join('') || '<li class="muted-text">ยังไม่มีหัวข้อที่เปิดรับ</li>'}</ul>`);
  }, { public: true });

  /* ---------- ส่งงานหัวข้อเดียว ---------- */
  route('/s/:cid/:aid', (root, { cid, aid }) => {
    const c = course(cid); const a = D().assignments.find(x => x.id === aid && x.courseId === cid && !x.archived);
    if (!c || !a) return notFound(root, '');
    root.innerHTML = frame(esc(a.title), `${esc(c.code)} กลุ่ม ${esc(c.section)} · กำหนดส่ง ${fmtDate(a.due)}`);
    const body = $('#pbody');
    identify(body, { allowed: D().enroll[cid], stepsN: 3, onConfirm: (who) => {
      const subs = D().subs[aid] = D().subs[aid] || {}; const prev = subs[who.id]; const g = a.type === 'group' ? groupOf(cid, who.id) : null;
      const late = new Date().toISOString().slice(0, 10) > a.due;
      if (prev && !a.allowResubmit) { body.innerHTML = steps(2) + `<div class="note">คุณส่งงานนี้แล้วเมื่อ ${fmtDT(prev.at)} หัวข้อนี้ส่งได้ครั้งเดียว หากต้องการแก้ไขกรุณาติดต่ออาจารย์</div>`; return; }
      body.innerHTML = steps(2) + `<h3>${esc(a.title)}</h3><p class="small muted-text mt-s mb">คะแนนเต็ม ${a.max} · ${a.type === 'group' ? `งานกลุ่ม (${esc(g?.name || 'ไม่พบกลุ่ม')})` : 'งานเดี่ยว'}</p><div class="note mb">${esc(a.desc)}</div>
        ${prev ? `<div class="note warn mb">คุณส่งแล้วเมื่อ ${fmtDT(prev.at)} การส่งครั้งนี้จะแทนฉบับเดิม</div>` : ''}${late ? '<div class="note warn mb">เลยกำหนดส่งแล้ว ระบบจะบันทึกว่าส่งล่าช้า</div>' : ''}
        <form id="sf" novalidate>${a.submitMode === 'link' ? `<div class="field"><label for="lnk">ลิงก์งาน</label><input class="input" id="lnk" type="url" placeholder="https://" value="${esc(prev?.link || '')}"><div class="help">ตั้งค่าการแชร์ให้อาจารย์เปิดดูได้</div></div>` : `<div class="field"><label for="fl">ไฟล์งาน</label><input class="input" id="fl" type="file"><div class="help">ขนาดไม่เกิน 20 MB</div></div>`}<div class="error-text" id="err" role="alert"></div><button class="btn btn-primary btn-lg" style="width:100%">${ic('upload')}ส่งงาน</button></form>`;
      $('#sf', body).onsubmit = (e) => { e.preventDefault(); let link;
        if (a.submitMode === 'link') { link = $('#lnk', body).value.trim(); if (!/^https?:\/\/\S+\.\S+/.test(link)) { $('#err', body).textContent = 'กรุณาวางลิงก์ที่ขึ้นต้นด้วย http:// หรือ https://'; return; } }
        else { const f = $('#fl', body).files[0]; if (!f) { $('#err', body).textContent = 'กรุณาเลือกไฟล์'; return; } if (f.size > 20 * 1024 * 1024) { $('#err', body).textContent = 'ไฟล์ใหญ่เกิน 20 MB'; return; } link = '#file:' + f.name; }
        const rec = { link, at: new Date().toISOString(), late, by: who.id };
        const members = g ? [...g.members] : [who.id]; for (const m of members) subs[m] = { ...rec, group: g?.name };
        save(); const code = 'SPU-' + Date.now().toString(36).toUpperCase().slice(-6);
        body.innerHTML = `<div class="success"><div class="ring">${ic('check')}</div><h3>ส่งงานสำเร็จ</h3><p class="muted-text mt-s">${esc(who.name)} · ${fmtDT(rec.at)}${late ? ' · ส่งล่าช้า' : ''}</p>${g ? `<p class="small muted-text">บันทึกให้สมาชิก ${members.length} คนใน${esc(g.name)}</p>` : ''}<div class="confirm-box mt" style="text-align:left"><div class="small muted-text">รหัสยืนยันการส่ง</div><div class="big mono">${code}</div><div class="small muted-text mt-s">${a.allowResubmit ? 'ส่งซ้ำได้ก่อนกำหนดส่ง ระบบเก็บฉบับล่าสุด' : 'หัวข้อนี้ส่งได้ครั้งเดียว'}</div></div><a class="btn btn-ghost mt" href="#/s/${cid}">ดูหัวข้ออื่น</a></div>`; };
    } });
  }, { public: true });

  /* ---------- เช็กชื่อ ---------- */
  route('/checkin/:rid', (root, { rid }) => {
    const r = D().rounds.find(x => x.id === rid); if (!r) return notFound(root, '');
    const c = course(r.courseId); const now = nowLocal();
    root.innerHTML = frame('เช็กชื่อเข้าเรียน', `${esc(c.code)} กลุ่ม ${esc(c.section)} · สัปดาห์ที่ ${r.week} · ${esc(r.name)}`);
    const body = $('#pbody');
    if (now < r.open) { body.innerHTML = `<div class="empty">${ic('clock')}<h3>ยังไม่เปิดรับ</h3><p class="mt-s">เปิดรับ ${fmtDT(r.open)}</p></div>`; return; }
    if (now > r.close) { body.innerHTML = `<div class="empty">${ic('lock')}<h3>ปิดรับเช็กชื่อแล้ว</h3><p class="mt-s">ปิดเมื่อ ${fmtDT(r.close)} หากมีเหตุจำเป็น ติดต่ออาจารย์เพื่อบันทึกแทน</p></div>`; return; }
    identify(body, { allowed: D().enroll[r.courseId], stepsN: 2, onConfirm: (who) => {
      if (nowLocal() > r.close) { body.innerHTML = `<div class="empty">${ic('lock')}<h3>ปิดรับเช็กชื่อแล้ว</h3></div>`; return; }
      const ex = r.records[who.id];
      if (ex) { body.innerHTML = `<div class="success"><div class="ring">${ic('check')}</div><h3>คุณเช็กชื่อรอบนี้แล้ว</h3><p class="muted-text mt-s">${esc(who.name)} · ${fmtTime(ex.at)}</p><p class="small muted-text">ระบบบันทึกได้ครั้งเดียวต่อรอบ</p></div>`; return; }
      const mins = (Date.now() - new Date(r.open)) / 60000; const st = mins > 15 ? 'late' : 'present';
      r.records[who.id] = { status: st, at: new Date().toISOString(), by: 'self' }; save();
      body.innerHTML = `<div class="success"><div class="ring">${ic('check')}</div><h3>เช็กชื่อสำเร็จ</h3><p class="muted-text mt-s">${esc(who.name)}</p><span class="badge ${st === 'late' ? 'b-warn' : 'b-ok'} mt-s">${st === 'late' ? 'มาสาย' : 'มาเรียน'} · ${fmtTime(r.records[who.id].at)}</span></div>`;
    } });
  }, { public: true });

  /* ---------- ลงทะเบียนกิจกรรม ---------- */
  route('/act/:id', (root, { id }) => {
    const a = D().activities.find(x => x.id === id); if (!a) return notFound(root, '');
    const now = nowLocal();
    root.innerHTML = frame(esc(a.name), `${a.courseCode ? esc(a.courseCode) + ' ' + esc(a.courseName) + ' · ' : ''}${fmtDate(a.date)} · ${fmtTime(a.start)}–${fmtTime(a.end)}`);
    const body = $('#pbody');
    if (now < a.start) { body.innerHTML = `<div class="empty">${ic('clock')}<h3>ยังไม่เปิดลงทะเบียน</h3><p class="mt-s">เปิด ${fmtDT(a.start)} (เวลาประเทศไทย)</p></div>`; return; }
    if (now > a.end) { body.innerHTML = `<div class="empty">${ic('lock')}<h3>ปิดลงทะเบียนแล้ว</h3><p class="mt-s">ปิดเมื่อ ${fmtDT(a.end)}</p></div>`; return; }
    const done = (who) => {
      if (nowLocal() > a.end) { body.innerHTML = `<div class="empty">${ic('lock')}<h3>ปิดลงทะเบียนแล้ว</h3></div>`; return; }
      const ex = a.regs.find(x => x.id === who.id);
      if (ex) { body.innerHTML = `<div class="success"><div class="ring">${ic('check')}</div><h3>คุณลงทะเบียนแล้ว</h3><p class="muted-text mt-s">${esc(ex.name)} · ${fmtTime(ex.at)}</p><p class="small muted-text">ลงทะเบียนได้ครั้งเดียวต่อรหัส</p></div>`; return; }
      const rec = { id: who.id, name: who.name, at: new Date().toISOString(), by: 'self' }; a.regs.push(rec); save();
      body.innerHTML = `<div class="success"><div class="ring">${ic('check')}</div><h3>ลงทะเบียนสำเร็จ</h3><p class="muted-text mt-s">${esc(who.name)} · ${fmtTime(rec.at)}</p></div>`;
    };
    if (a.source === 'import') identify(body, { stepsN: 2, lookup: (sid) => a.roster.find(x => x.id === sid), onConfirm: done });
    else {
      body.innerHTML = steps(0, 2) + `<form id="rf" novalidate><div class="field"><label for="sid">รหัสนักศึกษา</label><input class="input" id="sid" inputmode="numeric"></div><div class="field"><label for="nm">ชื่อ–นามสกุล</label><input class="input" id="nm"></div><div class="error-text" id="err" role="alert"></div><button class="btn btn-primary btn-lg" style="width:100%">ถัดไป</button></form>`;
      $('#rf', body).onsubmit = (e) => { e.preventDefault(); const sid = $('#sid', body).value.replace(/\s/g, ''); const nm = $('#nm', body).value.trim();
        if (!/^\d{6,12}$/.test(sid)) { $('#err', body).textContent = 'รหัสนักศึกษาต้องเป็นตัวเลข 6–12 หลัก'; return; } if (nm.length < 3) { $('#err', body).textContent = 'กรุณากรอกชื่อ–นามสกุล'; return; }
        body.innerHTML = steps(1, 2) + `<div class="confirm-box"><div class="small muted-text mono">${esc(sid)}</div><div class="big">${esc(nm)}</div></div><div class="row"><button class="btn btn-ghost grow" id="no">แก้ไข</button><button class="btn btn-primary grow" id="yes">ยืนยันลงทะเบียน</button></div>`;
        $('#no', body).onclick = () => location.reload(); $('#yes', body).onclick = () => done({ id: sid, name: nm }); };
    }
  }, { public: true });
})();
