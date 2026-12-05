/* ส่วนเพิ่มชุดที่ 3: โหมดมืด, พอร์ทัลนักศึกษา (รหัส + PIN), รายละเอียดงานพร้อมไฟล์แนบ, รีเซ็ต PIN นักศึกษา */
(function () {
  const { ic, $, $$, esc, fmtDate, fmtDT, nowLocal, today, toast, modal, D, student, course, courseAssign, groupOf, gradeOf, route, go, save, hashPin } = window.SC;

  /* ---------- 1) โหมดมืด ---------- */
  const THEME_KEY = 'spu-sc-theme';
  const curTheme = () => document.documentElement.dataset.theme || 'light';
  function setTheme(t, remember = true) { document.documentElement.dataset.theme = t; if (remember) { try { localStorage.setItem(THEME_KEY, t); } catch (e) { } } paintThemeBtns(); }
  function paintThemeBtns() { $$('.theme-btn').forEach(b => { const dark = curTheme() === 'dark'; b.innerHTML = dark ? SUN : MOON; b.setAttribute('aria-pressed', dark); b.title = dark ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'; }); }
  const MOON = '<svg class="svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
  const SUN = '<svg class="svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  document.addEventListener('click', (e) => { if (e.target.closest('.theme-btn')) setTheme(curTheme() === 'dark' ? 'light' : 'dark'); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', (e) => { if (!localStorage.getItem(THEME_KEY)) setTheme(e.matches ? 'dark' : 'light', false); });
  new MutationObserver(() => { if ($$('.theme-btn').some(b => !b.innerHTML)) paintThemeBtns(); }).observe(document.documentElement, { childList: true, subtree: true });
  window.SC.setTheme = setTheme;

  // เพิ่มการ์ด "ธีม" ในหน้าตั้งค่า
  const baseSettings = window.SC.settingsPage;
  if (baseSettings) window.SC.settingsPage = (v) => {
    baseSettings(v);
    const card = $('#df')?.closest('section'); if (!card) return;
    const saved = localStorage.getItem(THEME_KEY) || 'auto';
    card.insertAdjacentHTML('beforeend', `<h3 class="mt mb">ธีมการแสดงผล</h3><div class="seg" role="radiogroup" aria-label="ธีม">${[['light', 'สว่าง'], ['dark', 'มืด'], ['auto', 'ตามระบบ']].map(([k, t]) => `<button type="button" data-theme-opt="${k}" class="${saved === k ? 'on' : ''}" role="radio" aria-checked="${saved === k}">${t}</button>`).join('')}</div><div class="help mt-s">มีผลทันทีและจำไว้ในเบราว์เซอร์นี้</div>`);
    $$('[data-theme-opt]', card).forEach(b => b.onclick = () => { const k = b.dataset.themeOpt;
      if (k === 'auto') { localStorage.removeItem(THEME_KEY); setTheme(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', false); } else setTheme(k);
      $$('[data-theme-opt]', card).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); });
  };

  /* ---------- 2) พอร์ทัลนักศึกษา ---------- */
  D().studentPins = D().studentPins || {};
  const SKEY = 'spu-sc-student', LKEY = 'spu-sc-student-lock';
  const meS = () => { try { const id = sessionStorage.getItem(SKEY); return id ? student(id) : null; } catch (e) { return null; } };
  const myCourses = (sid) => D().courses.filter(c => (D().enroll[c.id] || []).includes(sid) && (c.status || 'เปิดสอน') !== 'ร่าง');
  const lockInfo = (sid) => { const all = JSON.parse(localStorage.getItem(LKEY) || '{}'); return all[sid] || { n: 0, until: 0 }; };
  const setLock = (sid, v) => { const all = JSON.parse(localStorage.getItem(LKEY) || '{}'); if (v) all[sid] = v; else delete all[sid]; localStorage.setItem(LKEY, JSON.stringify(all)); };
  const weakPin = (p) => /^(\d)\1{5}$/.test(p) || '0123456789'.includes(p) || '9876543210'.includes(p);

  const shellP = (inner, wide) => `<div class="public portal"><div class="portal-top"><div class="brand"><div class="brand-mark">SPU</div><div><div class="brand-name">SmartClass</div><div class="brand-sub">พอร์ทัลนักศึกษา</div></div></div><span class="grow"></span><button class="theme-btn" aria-label="สลับโหมดมืด/สว่าง"></button>${meS() ? `<button class="btn btn-ghost btn-sm" id="pOut">${ic('logout')}ออกจากระบบ</button>` : ''}</div><div class="${wide ? 'portal-wrap' : 'public-card'}">${inner}</div><p class="small muted-text mt" style="text-align:center">ข้อมูลของคุณใช้เพื่อการเรียนการสอนเท่านั้น</p></div>`;
  const bindOut = () => { const b = $('#pOut'); if (b) b.onclick = () => { sessionStorage.removeItem(SKEY); toast('ออกจากระบบแล้ว'); location.hash = '#/me'; window.SC.render(); }; };

  function portalLogin(root) {
    root.innerHTML = shellP(`<div class="head"><h2>เข้าสู่พอร์ทัลนักศึกษา</h2><p>ดูงาน คะแนน การเข้าเรียน และประกาศของทุกรายวิชา</p></div><div class="body" id="pb"></div>`);
    const body = $('#pb'); bindOut();
    const stepId = () => {
      body.innerHTML = `<form id="f1" novalidate><div class="field"><label for="sid">รหัสนักศึกษา</label><input class="input" id="sid" inputmode="numeric" autocomplete="username" placeholder="เช่น 66010001" style="font-size:18px;letter-spacing:.06em"><div class="error-text" id="err" role="alert"></div></div><button class="btn btn-primary btn-lg" style="width:100%">ถัดไป ${ic('arrowRight')}</button></form>`;
      $('#sid', body).focus();
      $('#f1', body).onsubmit = (e) => { e.preventDefault(); const id = $('#sid', body).value.replace(/\s/g, '');
        if (!/^\d{6,12}$/.test(id)) { $('#err', body).textContent = 'รหัสนักศึกษาต้องเป็นตัวเลข 6–12 หลัก'; return; }
        const s = student(id); if (!s || !myCourses(id).length) { $('#err', body).textContent = 'ไม่พบรหัสนี้ในรายวิชาที่เปิดสอน ตรวจสอบรหัสหรือติดต่ออาจารย์'; return; }
        D().studentPins[id] ? stepPin(s) : stepConfirm(s); };
    };
    const stepConfirm = (s) => {
      body.innerHTML = `<p class="small muted-text mb">เข้าใช้ครั้งแรก ตรวจสอบว่าชื่อด้านล่างเป็นของคุณ</p><div class="confirm-box"><div class="small muted-text mono">${esc(s.id)}</div><div class="big">${esc(s.name)}</div></div><div class="row"><button class="btn btn-ghost grow" id="no">ไม่ใช่ฉัน</button><button class="btn btn-primary grow" id="yes">${ic('check')}ใช่ ตั้ง PIN</button></div>`;
      $('#no', body).onclick = stepId; $('#yes', body).onclick = () => stepSet(s);
    };
    const stepSet = (s) => {
      body.innerHTML = `<form id="f3" novalidate><p class="small muted-text mb">ตั้ง PIN 6 หลักสำหรับเข้าพอร์ทัลครั้งถัดไป ห้ามใช้เลขซ้ำหรือเลขเรียง</p><div class="field"><label for="p1">PIN ใหม่</label><input class="input pin-input" id="p1" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div><div class="field"><label for="p2">ยืนยัน PIN</label><input class="input pin-input" id="p2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"><div class="error-text" id="err" role="alert"></div></div><button class="btn btn-primary btn-lg" style="width:100%">บันทึก PIN และเข้าสู่ระบบ</button></form>`;
      $('#p1', body).focus();
      $('#f3', body).onsubmit = async (e) => { e.preventDefault(); const p1 = $('#p1', body).value, p2 = $('#p2', body).value; const err = $('#err', body);
        if (!/^\d{6}$/.test(p1)) { err.textContent = 'PIN ต้องเป็นตัวเลข 6 หลัก'; return; } if (weakPin(p1)) { err.textContent = 'PIN เดาง่ายเกินไป'; return; } if (p1 !== p2) { err.textContent = 'PIN ทั้งสองช่องไม่ตรงกัน'; return; }
        D().studentPins[s.id] = await hashPin('S' + s.id, p1); save(); sessionStorage.setItem(SKEY, s.id); toast('ตั้ง PIN แล้ว'); window.SC.render(); };
    };
    const stepPin = (s) => {
      body.innerHTML = `<form id="f2" novalidate><div class="confirm-box mb"><div class="small muted-text mono">${esc(s.id)}</div><div class="big">${esc(s.name)}</div></div><div class="field"><label for="pin">PIN 6 หลัก</label><input class="input pin-input" id="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"><div class="error-text" id="err" role="alert"></div><div class="help">ลืม PIN ให้แจ้งอาจารย์ผู้สอนเพื่อรีเซ็ต</div></div><div class="row"><button type="button" class="btn btn-ghost" id="back">${ic('arrowLeft')}เปลี่ยนรหัส</button><button class="btn btn-primary grow">เข้าสู่ระบบ</button></div></form>`;
      $('#pin', body).focus(); $('#back', body).onclick = stepId;
      $('#f2', body).onsubmit = async (e) => { e.preventDefault(); const err = $('#err', body); const L = lockInfo(s.id);
        if (L.until > Date.now()) { err.textContent = `ใส่ PIN ผิดหลายครั้ง กรุณารอ ${Math.ceil((L.until - Date.now()) / 60000)} นาที`; return; }
        const ok = (await hashPin('S' + s.id, $('#pin', body).value)) === D().studentPins[s.id];
        if (!ok) { const n = L.n + 1; setLock(s.id, { n: n >= 5 ? 0 : n, until: n >= 5 ? Date.now() + 5 * 60000 : 0 }); err.textContent = n >= 5 ? 'ใส่ PIN ผิด 5 ครั้ง ระบบล็อก 5 นาที' : `PIN ไม่ถูกต้อง (เหลือ ${5 - n} ครั้ง)`; $('#pin', body).value = ''; return; }
        setLock(s.id, null); sessionStorage.setItem(SKEY, s.id); window.SC.render(); };
    };
    stepId();
  }

  const subState = (a, sid) => { const sub = D().subs[a.id]?.[sid]; const sc = D().scores[a.id]?.[sid];
    if (sc != null) return ['ได้คะแนนแล้ว', 'b-ok']; if (sub) return [sub.late ? 'ส่งแล้ว (ล่าช้า)' : 'ส่งแล้ว รอตรวจ', 'b-blue'];
    if (a.submitMode === 'none') return ['ไม่ต้องส่งออนไลน์', 'b-grey']; return a.due < today() ? ['ยังไม่ส่ง · เลยกำหนด', 'b-bad'] : ['ยังไม่ส่ง', 'b-warn']; };

  route('/me', (root, p, q) => {
    const s = meS(); if (!s) return portalLogin(root);
    const cs = myCourses(s.id); if (!cs.length) { sessionStorage.removeItem(SKEY); return portalLogin(root); }
    const c = cs.find(x => x.id === q.c) || cs[0]; const as = courseAssign(c.id); const t = today();
    const rounds = D().rounds.filter(r => r.courseId === c.id && r.date <= t); const att = rounds.map(r => r.records[s.id]?.status || 'absent');
    const attOk = att.filter(x => x === 'present' || x === 'late').length; const attPct = rounds.length ? Math.round(attOk / rounds.length * 100) : 0;
    const totalW = as.reduce((x, a) => x + a.weight, 0) || 1; let earned = 0, counted = 0; as.forEach(a => { const v = D().scores[a.id]?.[s.id]; if (v != null) { earned += v / a.max * a.weight; counted += a.weight; } });
    const todo = as.filter(a => a.submitMode !== 'none' && !D().subs[a.id]?.[s.id] && D().scores[a.id]?.[s.id] == null);
    const anns = (D().announcements[c.id] || []).filter(n => n.published && (!n.scheduleAt || n.scheduleAt <= nowLocal())).slice(0, 4);
    const mats = (D().materials[c.id] || []).filter(m => m.published); const g = groupOf(c.id, s.id);
    const ATT = { present: ['มา', 'b-ok'], late: ['สาย', 'b-warn'], leave: ['ลา', 'b-blue'], absent: ['ขาด', 'b-bad'] };
    root.innerHTML = shellP(`<div class="portal-hello card card-pad mb"><div><div class="eyebrow small">สวัสดี</div><h2>${esc(s.name)}</h2><div class="small muted-text mono">${esc(s.id)}${g ? ' · ' + esc(g.name) : ''}</div></div><div class="field" style="margin:0;min-width:240px"><label for="pc">รายวิชา</label><select class="input" id="pc">${cs.map(x => `<option value="${x.id}" ${x === c ? 'selected' : ''}>${esc(x.code)} ${esc(x.name)} · กลุ่ม ${esc(x.section)}</option>`).join('')}</select></div></div>
      <div class="grid g4 stats mb"><div class="card stat"><div class="label">งานที่ต้องส่ง</div><div class="value">${todo.length}</div><div class="small muted-text">จาก ${as.length} หัวข้อ</div></div><div class="card stat"><div class="label">คะแนนสะสม</div><div class="value">${earned.toFixed(1)}<small>/${counted}</small></div><div class="small muted-text">จากน้ำหนักที่ประเมินแล้ว ${counted}% ของ ${totalW}%</div></div><div class="card stat"><div class="label">การเข้าเรียน</div><div class="value">${attPct}<small>%</small></div><div class="small muted-text">${attOk}/${rounds.length} ครั้ง</div></div><div class="card stat"><div class="label">แนวโน้มเกรด</div><div class="value">${counted ? gradeOf(earned / counted * 100, c.gradeCriteria) : '–'}</div><div class="small muted-text">ประมาณจากงานที่มีคะแนนแล้ว</div></div></div>
      <div class="grid g3"><section class="card span2"><div class="card-head">${ic('clipboard')}<h3>งานและคะแนน</h3></div><div class="table-wrap"><table class="tbl"><thead><tr><th>หัวข้อ</th><th>กำหนดส่ง</th><th>สถานะ</th><th class="num">คะแนน</th><th class="num"></th></tr></thead><tbody>${as.map(a => { const st = subState(a, s.id); const v = D().scores[a.id]?.[s.id]; return `<tr><td class="wrap"><b style="font-weight:500">${esc(a.title)}</b><div class="small muted-text">${a.type === 'group' ? 'งานกลุ่ม' : 'งานเดี่ยว'} · น้ำหนัก ${a.weight}%${a.files?.length ? ` · ${ic('file')} ${a.files.length}` : ''}</div></td><td class="small">${fmtDate(a.due)}</td><td><span class="badge ${st[1]}">${st[0]}</span></td><td class="num mono">${v != null ? `<b>${v}</b>/${a.max}` : '–'}</td><td class="actions-cell"><a class="btn btn-soft btn-sm" href="#/me/a/${a.id}">รายละเอียด</a></td></tr>`; }).join('') || '<tr><td colspan="5" class="empty">ยังไม่มีงาน</td></tr>'}</tbody></table></div></section>
        <div class="grid" style="gap:16px;align-content:start"><section class="card"><div class="card-head">${ic('megaphone')}<h3>ประกาศล่าสุด</h3></div><ul class="list">${anns.map(n => `<li style="align-items:flex-start">${window.SC.dateChip(n.scheduleAt ? n.scheduleAt.slice(0, 10) : n.date)}<div class="grow"><div class="t">${esc(n.title)}</div><p class="small muted-text mt-s">${esc(n.body)}</p>${window.SC.annFiles ? window.SC.annFiles(n) : ''}</div></li>`).join('') || '<li class="muted-text small">ยังไม่มีประกาศ</li>'}</ul></section>
        <section class="card"><div class="card-head">${ic('check')}<h3>การเข้าเรียน</h3></div><div class="card-pad"><div class="att-dots">${rounds.map((r, i) => `<span class="badge ${ATT[att[i]][1]}" title="${esc(r.name)} · ${fmtDate(r.date)}">ส.${r.week} ${ATT[att[i]][0]}</span>`).join('') || '<span class="small muted-text">ยังไม่มีรอบเช็กชื่อ</span>'}</div></div></section></div></div>
      <section class="card mt"><div class="card-head">${ic('folder')}<h3>สื่อการสอน</h3><span class="badge b-grey">${mats.length}</span></div><ul class="list">${mats.slice().sort((x, y) => (+x.week || 99) - (+y.week || 99)).map(m => `<li><div class="icon-chip">${ic('file')}</div><div class="grow"><div class="t">${esc(m.title)}</div><div class="s">${esc(m.cat)}${m.week ? ' · สัปดาห์ ' + m.week : ''}</div></div>${/^https?:\/\//.test(m.url || '') ? `<button class="btn btn-ghost btn-sm" data-open-mat="${c.id}|${m.id}" data-student>เปิด</button>` : '<span class="small muted-text">ยังไม่มีลิงก์</span>'}</li>`).join('') || '<li class="muted-text small">ยังไม่มีสื่อที่เผยแพร่</li>'}</ul></section>`, true);
    bindOut(); $('#pc').onchange = (e) => { location.hash = '#/me?c=' + e.target.value; };
  }, { public: true });

  route('/me/a/:aid', (root, { aid }) => {
    const s = meS(); if (!s) { location.hash = '#/me'; return; }
    const a = D().assignments.find(x => x.id === aid && !x.archived); const c = a && course(a.courseId);
    if (!a || !c || !(D().enroll[c.id] || []).includes(s.id)) { root.innerHTML = shellP(`<div class="head"><h2>ไม่พบงานนี้</h2><p>งานอาจถูกปิดหรือคุณไม่ได้ลงทะเบียนรายวิชานี้</p></div><div class="body"><a class="btn btn-primary" href="#/me">กลับหน้าหลัก</a></div>`); bindOut(); return; }
    const sub = D().subs[a.id]?.[s.id]; const v = D().scores[a.id]?.[s.id]; const note = D().notes[a.id]?.[s.id]; const st = subState(a, s.id); const g = a.type === 'group' ? groupOf(c.id, s.id) : null;
    const open = a.submitMode !== 'none' && (!sub || a.allowResubmit);
    root.innerHTML = shellP(`<a class="btn btn-ghost btn-sm mb" href="#/me?c=${c.id}">${ic('arrowLeft')}กลับไปที่ ${esc(c.code)}</a><section class="card card-pad mb"><div class="eyebrow small">${esc(c.code)} · ${esc(c.name)}</div><h2 class="mt-s">${esc(a.title)}</h2><div class="flex mt-s" style="flex-wrap:wrap;gap:8px"><span class="badge ${st[1]}">${st[0]}</span><span class="badge b-grey">${a.type === 'group' ? 'งานกลุ่ม' + (g ? ' · ' + esc(g.name) : '') : 'งานเดี่ยว'}</span><span class="badge b-grey">กำหนดส่ง ${fmtDate(a.due)}</span><span class="badge b-grey">คะแนนเต็ม ${a.max} · น้ำหนัก ${a.weight}%</span></div>
      <h3 class="mt mb">คำชี้แจง</h3><div class="note">${esc(a.desc || 'ไม่มีคำชี้แจงเพิ่มเติม')}</div>
      <h3 class="mt mb">ไฟล์แนบและลิงก์ประกอบ</h3>${a.files?.length ? `<ul class="list" style="border:1px solid var(--line);border-radius:12px">${a.files.map(f => `<li><div class="icon-chip">${ic(f.url && f.url !== '#' ? 'link' : 'file')}</div><div class="grow"><div class="t">${esc(f.name)}</div>${f.size ? `<div class="s">${(f.size / 1024 / 1024).toFixed(2)} MB</div>` : ''}</div>${f.url && f.url !== '#' ? `<a class="btn btn-soft btn-sm" href="${esc(f.url)}" target="_blank" rel="noopener">เปิด</a>` : '<span class="small muted-text">ไฟล์จะดาวน์โหลดได้เมื่อเชื่อม Server</span>'}</li>`).join('')}</ul>` : '<p class="small muted-text">ไม่มีไฟล์แนบ</p>'}</section>
      <div class="grid g2"><section class="card card-pad"><h3 class="mb">งานที่ส่ง</h3>${sub ? `<p>${sub.link && !sub.link.startsWith('#') ? `<a href="${esc(sub.link)}" target="_blank" rel="noopener">${esc(sub.link)}</a>` : esc((sub.link || '').replace('#file:', 'ไฟล์: '))}</p><p class="small muted-text mt-s">ส่งเมื่อ ${fmtDT(sub.at)}${sub.late ? ' · ส่งล่าช้า' : ''}${sub.group ? ' · ส่งในนาม' + esc(sub.group) : ''}</p>` : '<p class="muted-text">ยังไม่ได้ส่ง</p>'}${open ? `<a class="btn btn-primary mt" href="#/s/${c.id}/${a.id}">${ic('upload')}${sub ? 'ส่งฉบับใหม่' : 'ส่งงาน'}</a>` : ''}</section>
        <section class="card card-pad"><h3 class="mb">คะแนนและความเห็น</h3>${v != null ? `<div class="value" style="font-size:34px;font-weight:600;color:var(--ink)">${v}<small class="muted-text" style="font-size:16px">/${a.max}</small></div>` : '<p class="muted-text">ยังไม่มีคะแนน</p>'}${note ? `<div class="note mt">${esc(typeof note === 'string' ? note : note.text || '')}</div>` : ''}</section></div>`, true);
    bindOut();
  }, { public: true });

  // ลิงก์ไปพอร์ทัลจากหน้าเลือกหัวข้อส่งงาน และแสดงไฟล์แนบในหน้าส่งงาน
  window.addEventListener('hashchange', () => setTimeout(enhancePublic, 0)); document.addEventListener('DOMContentLoaded', () => setTimeout(enhancePublic, 0));
  function enhancePublic() {
    const h = location.hash.slice(1); const m = h.match(/^\/s\/([^/?]+)(?:\/([^/?]+))?/); if (!m || $('#portalLink')) return;
    const card = $('.public-card'); if (!card) return;
    if (!document.documentElement.classList.contains('cloud-student')) card.insertAdjacentHTML('afterend', `<a id="portalLink" class="btn btn-ghost mt" href="#/me">${ic('user')}ดูงานและคะแนนทั้งหมดในพอร์ทัลนักศึกษา</a>`);
    if (m[2]) { const a = D().assignments.find(x => x.id === m[2]); if (a?.files?.length) $('.public-card .head').insertAdjacentHTML('beforeend', `<p style="margin-top:8px">${ic('file')} มีไฟล์แนบ ${a.files.length} รายการ · ดูได้ในพอร์ทัลนักศึกษา</p>`); }
  }

  /* ---------- 3) รีเซ็ต PIN พอร์ทัลจากหน้าแก้ไขนักศึกษา ---------- */
  const baseEdit = window.SC.editStudent;
  window.SC.editStudent = (sid, done) => {
    baseEdit(sid, done);
    const foot = $('.modal-bg:last-of-type .modal-foot'); if (!foot) return;
    const has = !!D().studentPins[sid];
    foot.insertAdjacentHTML('afterbegin', `<button class="btn btn-ghost" id="rsPin" ${has ? '' : 'disabled title="นักศึกษายังไม่ได้ตั้ง PIN"'}>${ic('lock')}${has ? 'รีเซ็ต PIN พอร์ทัล' : 'ยังไม่ได้ตั้ง PIN'}</button><span class="grow"></span>`);
    $('#rsPin', foot).onclick = () => { delete D().studentPins[sid]; setLock(sid, null); save(); toast('รีเซ็ต PIN แล้ว นักศึกษาตั้งใหม่ได้เมื่อเข้าพอร์ทัลครั้งถัดไป'); const b = $('#rsPin', foot); b.disabled = true; b.innerHTML = ic('lock') + 'รีเซ็ตแล้ว'; };
  };
})();
