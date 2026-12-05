/* กิจกรรมสด: Word Cloud, Live Poll, Brainstorm Board, แชตสด
   อาจารย์สร้างหัวข้อเอง (ผูกกับรายวิชาได้) เก็บไว้ใช้ซ้ำ และให้นักศึกษาตอบผ่าน QR ที่หน้า #/l/<id> */
(function () {
  const { ic, $, $$, esc, fmtTime, uid, toast, modal, confirmBox, qrModal, D, route, pageHead, save } = window.SC;
  const ACC = ['#2563C9', '#0EA5A4', '#F59E0B', '#E11D48', '#7C3AED', '#16A34A', '#0284C7', '#EA580C'];
  const COL = ['#2563C9', '#0E7490', '#4338CA', '#0F766E', '#B45309', '#BE185D'];
  const BAD = /(โง่|ควาย|เหี้ย|สัส|fuck|shit)/i;
  const TYPES = {
    wordcloud: { name: 'Word Cloud', icon: 'cloud', ask: 'คำถาม', ph: 'เช่น คุณสมบัติสำคัญของผู้จัดการที่ดีคืออะไร', verb: 'คำตอบ' },
    poll: { name: 'Live Poll', icon: 'poll', ask: 'คำถามโหวต', ph: 'เช่น รูปแบบการเรียนที่ช่วยให้เข้าใจมากที่สุด', verb: 'โหวต' },
    board: { name: 'Brainstorm Board', icon: 'wall', ask: 'หัวข้อระดมความคิด', ph: 'เช่น วิธีเพิ่มยอดขายให้ร้านค้าปลีกขนาดเล็ก', verb: 'ไอเดีย' },
    livewall: { name: 'แชตสด (Live Wall)', icon: 'megaphone', ask: 'หัวข้อแชต', ph: 'เช่น คำถามหรือความเห็นระหว่างเรียนบทที่ 3', verb: 'ข้อความ' },
  };
  const MAX_RESP = 500;
  const topics = () => (D().liveTopics = D().liveTopics || []);
  const byId = (id) => topics().find(t => t.id === id);
  const courseLabel = (cid) => { const c = (D().courses || []).find(x => x.id === cid); return c ? `${c.code} กลุ่ม ${c.section}` : 'ทุกรายวิชา'; };
  const shareHash = (t) => '#/l/' + t.id;

  // ตัวอย่างเริ่มต้น (ครั้งเดียว) จากข้อมูลสาธิตเดิม
  (function seed() {
    const d = D(); if (!d || d.pub || d._liveSeeded) return; const now = Date.now(), iso = (m) => new Date(now - m * 60000).toISOString();
    const words = { 'ภาวะผู้นำ': 6, 'ทีมเวิร์ก': 5, 'การสื่อสาร': 4, 'นวัตกรรม': 3, 'วางแผน': 3, 'ลูกค้า': 2, 'กลยุทธ์': 2 };
    topics().push(
      { id: 'lt1', type: 'wordcloud', title: 'คุณสมบัติสำคัญของผู้จัดการที่ดีคืออะไร', courseId: 'c1', open: true, at: iso(300), resp: Object.entries(words).flatMap(([w, n]) => Array.from({ length: n }, () => ({ t: w, at: iso(200) }))) },
      { id: 'lt2', type: 'poll', title: 'รูปแบบการเรียนที่ช่วยให้เข้าใจมากที่สุด', courseId: 'c1', open: true, at: iso(290), options: ['กรณีศึกษา', 'กิจกรรมกลุ่ม', 'บรรยาย', 'เกมตอบคำถาม'], resp: [[0, 12], [1, 18], [2, 5], [3, 9]].flatMap(([o, n]) => Array.from({ length: n }, () => ({ o, at: iso(180) }))) },
      { id: 'lt3', type: 'board', title: 'วิธีเพิ่มยอดขายให้ร้านค้าปลีกขนาดเล็ก', courseId: '', open: true, at: iso(280), cats: ['ไอเดียหลัก', 'ต้นทุนต่ำ', 'ระยะยาว'], resp: [['เพิ่มช่องทางขายออนไลน์', 0], ['ทำโปรแกรมสะสมแต้ม', 1], ['ร่วมมือกับร้านท้องถิ่น', 2], ['ใช้ข้อมูลลูกค้าวางแผนสต็อก', 0]].map(([t, c]) => ({ t, c, at: iso(150) })) },
      { id: 'lt4', type: 'livewall', title: 'ถาม–ตอบระหว่างเรียน', courseId: '', open: true, at: iso(270), resp: [{ n: 'ภูมิพัฒน์', t: 'ชอบกรณีศึกษาวันนี้มากครับ', at: iso(2) }, { n: 'ณัฐธิดา', t: 'อยากให้ยกตัวอย่างธุรกิจ SME เพิ่ม', at: iso(1) }] });
    d._liveSeeded = true; save();
  })();

  /* ---------- สร้าง/แก้ไขหัวข้อ ---------- */
  function topicForm(t, type, done) {
    const isNew = !t; t = t || { id: uid('lt'), type: type || 'wordcloud', title: '', courseId: '', open: true, resp: [], at: new Date().toISOString() };
    const locked = (t.resp || []).length > 0;
    const courses = (D().courses || []).filter(c => !c.archived);
    modal({ title: isNew ? 'สร้างหัวข้อกิจกรรมสด' : 'แก้ไขหัวข้อ', body: `
      <div class="row-2"><div class="field"><label for="lty">ประเภทกิจกรรม</label><select class="input" id="lty" ${locked ? 'disabled' : ''}>${Object.entries(TYPES).map(([k, x]) => `<option value="${k}" ${t.type === k ? 'selected' : ''}>${x.name}</option>`).join('')}</select></div>
        <div class="field"><label for="ltc">รายวิชา</label><select class="input" id="ltc"><option value="">ใช้ได้ทุกรายวิชา</option>${courses.map(c => `<option value="${c.id}" ${t.courseId === c.id ? 'selected' : ''}>${esc(c.code)} ${esc(c.name)} · กลุ่ม ${esc(c.section)}</option>`).join('')}</select></div></div>
      <div class="field"><label for="ltq" id="ltqL">คำถาม</label><textarea class="input" id="ltq" rows="2" maxlength="200"></textarea></div>
      <div class="field" id="ltoB"><label for="lto" id="ltoL">ตัวเลือก (บรรทัดละ 1 ตัวเลือก)</label><textarea class="input" id="lto" rows="4"></textarea><div class="help" id="ltoH"></div></div>
      ${locked ? '<div class="note warn">หัวข้อนี้มีคำตอบแล้ว เปลี่ยนประเภทหรือลดตัวเลือกไม่ได้ ถ้าต้องการเริ่มใหม่ให้ล้างคำตอบก่อน</div>' : ''}<div class="error-text" id="lte"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ltok">${ic('check')}${isNew ? 'สร้างหัวข้อ' : 'บันทึก'}</button>`,
      onMount: (el, close) => {
        const q$ = (s) => el.querySelector(s);
        q$('#ltq').value = t.title || '';
        const sync = () => { const ty = q$('#lty').value, x = TYPES[ty]; q$('#ltqL').textContent = x.ask; q$('#ltq').placeholder = x.ph;
          const show = ty === 'poll' || ty === 'board'; q$('#ltoB').style.display = show ? '' : 'none';
          if (ty === 'poll') { q$('#ltoL').textContent = 'ตัวเลือก (บรรทัดละ 1 ตัวเลือก)'; q$('#ltoH').textContent = '2–8 ตัวเลือก'; if (!q$('#lto').value) q$('#lto').value = (t.options || []).join('\n'); }
          if (ty === 'board') { q$('#ltoL').textContent = 'หมวดของโน้ต (บรรทัดละ 1 หมวด ไม่บังคับ)'; q$('#ltoH').textContent = 'นักศึกษาเลือกหมวดได้ตอนส่งไอเดีย สูงสุด 6 หมวด'; if (!q$('#lto').value) q$('#lto').value = (t.cats || ['ไอเดียหลัก', 'ต้นทุนต่ำ', 'ระยะยาว']).join('\n'); } };
        q$('#lty').onchange = () => { q$('#lto').value = ''; sync(); }; sync();
        q$('#ltok').onclick = () => { const err = (m) => { q$('#lte').textContent = m; }; const ty = q$('#lty').value; const title = q$('#ltq').value.trim();
          if (!title) return err('กรุณากรอก' + TYPES[ty].ask);
          const lines = [...new Set(q$('#lto').value.split('\n').map(s => s.trim()).filter(Boolean))];
          if (ty === 'poll') { if (lines.length < 2 || lines.length > 8) return err('ตัวเลือกต้องมี 2–8 ข้อ'); if (locked && lines.length < (t.options || []).length) return err('มีคนโหวตแล้ว ลดจำนวนตัวเลือกไม่ได้'); t.options = lines; }
          if (ty === 'board') t.cats = lines.slice(0, 6);
          Object.assign(t, { type: ty, title, courseId: q$('#ltc').value });
          if (isNew) topics().unshift(t); save(); close(); toast(isNew ? 'สร้างหัวข้อแล้ว' : 'บันทึกแล้ว'); done(t); };
      } });
  }

  /* ---------- รายการหัวข้อในหน้ากิจกรรมในชั้นเรียน ---------- */
  let filt = '';
  window.SC.liveTopicsPanel = (host, only) => {
    if (!host) return;
    const draw = () => {
      const all = topics().filter(t => !only || t.type === only);
      const xs = all.filter(t => !filt || t.courseId === filt || (filt === '_all' && !t.courseId));
      const cs = [...new Set(all.map(t => t.courseId).filter(Boolean))];
      host.innerHTML = `<section class="card mb lt-panel"><div class="card-head">${ic('sparkles')}<h3>${only ? 'หัวข้อ ' + TYPES[only].name + ' ทั้งหมดของฉัน' : 'หัวข้อกิจกรรมสดของฉัน'}</h3><select class="input input-sm" id="ltf" style="width:auto;margin-left:auto"><option value="">ทุกหัวข้อ (${all.length})</option>${cs.map(c => `<option value="${c}" ${filt === c ? 'selected' : ''}>${esc(courseLabel(c))}</option>`).join('')}<option value="_all" ${filt === '_all' ? 'selected' : ''}>ใช้ได้ทุกรายวิชา</option></select>${window.SC.viewToggle('livetopics')}<button class="btn btn-primary btn-sm" id="ltn">${ic('plus')}สร้างหัวข้อ</button></div>
        ${xs.length && window.SC.viewOf('livetopics') === 'grid' ? `<div class="grid g3 card-pad">${xs.map(t => `<article class="card"><div class="card-pad"><div class="flex mb"><span class="badge b-grey">${TYPES[t.type].name}</span>${t.open === false ? '<span class="badge b-grey">ปิดรับ</span>' : '<span class="badge b-ok">เปิดรับ</span>'}</div><h3><a href="#/tools/${t.type}?t=${t.id}" style="color:inherit">${esc(t.title)}</a></h3><p class="small muted-text mt-s">${esc(courseLabel(t.courseId))} · ตอบแล้ว ${(t.resp || []).length}</p></div><div class="toolbar" style="border-top:1px solid var(--line-soft);border-bottom:0"><a class="btn btn-primary btn-sm" href="#/tools/${t.type}?t=${t.id}">เปิดใช้</a><span class="grow"></span><button class="icon-btn" data-lq="${t.id}" title="QR ให้นักศึกษา">${ic('qr')}</button><button class="icon-btn" data-le="${t.id}" title="แก้ไข">${ic('edit')}</button><button class="icon-btn" data-ld="${t.id}" title="ลบ">${ic('trash')}</button></div></article>`).join('')}</div>` : xs.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>หัวข้อ</th><th>กิจกรรม</th><th>รายวิชา</th><th class="num">ตอบแล้ว</th><th>สถานะ</th><th class="num">จัดการ</th></tr></thead><tbody>${xs.map(t => `<tr><td class="wrap"><a href="#/tools/${t.type}?t=${t.id}"><b>${esc(t.title)}</b></a></td><td><span class="badge b-grey">${TYPES[t.type].name}</span></td><td class="small">${esc(courseLabel(t.courseId))}</td><td class="num mono">${(t.resp || []).length}</td><td>${t.open === false ? '<span class="badge b-grey">ปิดรับ</span>' : '<span class="badge b-ok">เปิดรับ</span>'}</td><td class="actions-cell"><a class="btn btn-primary btn-sm" href="#/tools/${t.type}?t=${t.id}">เปิดใช้</a><button class="icon-btn" data-lq="${t.id}" title="QR ให้นักศึกษา">${ic('qr')}</button><button class="icon-btn" data-le="${t.id}" title="แก้ไข">${ic('edit')}</button><button class="icon-btn" data-ld="${t.id}" title="ลบ">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div>`
          : `<div class="empty">${ic('sparkles')}<p>ยังไม่มีหัวข้อ กด "สร้างหัวข้อ" เพื่อตั้งคำถามของคุณเอง</p></div>`}</section>`;
      $('#ltf', host).onchange = (e) => { filt = e.target.value; draw(); }; window.SC.bindView(host, draw);
      $('#ltn', host).onclick = () => topicForm(null, only || 'wordcloud', (t) => { location.hash = `/tools/${t.type}?t=${t.id}`; });
      $$('[data-lq]', host).forEach(b => b.onclick = () => { const t = byId(b.dataset.lq); qrModal(t.title, `${TYPES[t.type].name} · ${courseLabel(t.courseId)}`, shareHash(t)); });
      $$('[data-le]', host).forEach(b => b.onclick = () => topicForm(byId(b.dataset.le), null, draw));
      $$('[data-ld]', host).forEach(b => b.onclick = async () => { const t = byId(b.dataset.ld); if (await confirmBox('ลบหัวข้อ', `ลบ “${esc(t.title)}” และคำตอบ ${(t.resp || []).length} รายการ`, 'ลบ')) { D().liveTopics = topics().filter(x => x !== t); save(); draw(); } });
    };
    draw();
  };

  /* ---------- หน้าใช้งานของอาจารย์ ---------- */
  const cr = (t) => () => `<a href="#/tools">กิจกรรมในชั้นเรียน</a> / <b>${t}</b>`;
  function teacherPage(type, v, q, body) {
    const list = topics().filter(t => t.type === type);
    const t = byId(q.t) && byId(q.t).type === type ? byId(q.t) : list[0];
    const X = TYPES[type];
    const picker = `<select class="input" id="tsel" aria-label="เลือกหัวข้อ" style="max-width:340px">${list.map(x => `<option value="${x.id}" ${x === t ? 'selected' : ''}>${esc(x.title)}${x.courseId ? ' · ' + esc(courseLabel(x.courseId)) : ''}</option>`).join('')}<option value="_new">+ สร้างหัวข้อใหม่</option></select>`;
    if (!t) { v.innerHTML = pageHead({ title: X.name, back: '/tools' }) + `<div class="card empty">${ic(X.icon)}<h3>ยังไม่มีหัวข้อ${X.name}</h3><p class="muted-text">สร้างหัวข้อเพื่อตั้งคำถามของคุณเอง แล้วให้นักศึกษาสแกน QR เข้ามาตอบ</p><button class="btn btn-primary mt-s" id="tnew">${ic('plus')}สร้างหัวข้อ</button></div>`;
      $('#tnew', v).onclick = () => topicForm(null, type, (n) => { location.hash = `/tools/${n.type}?t=${n.id}`; }); return; }
    t.resp = t.resp || [];
    const reDraw = () => teacherPage(type, v, { t: t.id }, body);
    v.innerHTML = pageHead({ title: X.name, sub: `${X.ask}: “${t.title}”`, back: '/tools', actions: `<button class="btn btn-ghost" id="tedit">${ic('edit')}แก้ไขหัวข้อ</button><button class="btn btn-ghost" id="qr">${ic('qr')}QR ให้นักศึกษา</button><button class="btn btn-primary" id="tog">${t.open === false ? 'เปิดรับ' + X.verb : 'ปิดรับ' + X.verb}</button>${type === 'poll' || type === 'board' ? `<button class="btn btn-ghost" data-fs title="เต็มจอ" aria-label="เต็มจอ">${ic('screen')}</button>` : ''}` }) +
      `<div class="toolbar lt-bar"><span class="small muted-text">หัวข้อ</span>${picker}<span class="badge ${t.open === false ? 'b-grey' : 'b-ok'}">${t.open === false ? 'ปิดรับ' : 'เปิดรับ'}</span><span class="small muted-text">${esc(courseLabel(t.courseId))}</span><span class="grow"></span><button class="btn btn-ghost btn-sm" id="clr">ล้าง${X.verb}ทั้งหมด</button></div><div id="lbody"></div><div id="ltp" class="mt"></div>`;
    $('#tsel', v).onchange = (e) => { if (e.target.value === '_new') { e.target.value = t.id; topicForm(null, type, (n) => { location.hash = `/tools/${n.type}?t=${n.id}`; }); } else location.hash = `/tools/${type}?t=${e.target.value}`; };
    $('#tedit').onclick = () => topicForm(t, null, (n) => { if (n.type !== type) location.hash = `/tools/${n.type}?t=${n.id}`; else reDraw(); });
    $('#qr').onclick = () => qrModal(t.title, `${X.name} · ${courseLabel(t.courseId)}`, shareHash(t));
    $('#tog').onclick = () => { t.open = t.open === false; save(); reDraw(); toast(t.open ? 'เปิดรับแล้ว' : 'ปิดรับแล้ว'); };
    $('#clr', v).onclick = async () => { if (!t.resp.length) return; if (await confirmBox('ล้างคำตอบ', `ลบ${X.verb}ทั้งหมด ${t.resp.length} รายการของหัวข้อนี้`, 'ล้าง')) { t.resp = []; save(); reDraw(); } };
    const add = (r) => { if (t.open === false) { toast('ปิดรับแล้ว', 'err'); return false; } if (t.resp.length >= MAX_RESP) { toast('ครบจำนวนสูงสุดแล้ว', 'err'); return false; } t.resp.push({ ...r, at: new Date().toISOString() }); save(); return true; };
    body($('#lbody', v), t, add, reDraw);
    window.SC.liveTopicsPanel($('#ltp', v), type);
  }

  route('/tools/wordcloud', (v, p, q) => teacherPage('wordcloud', v, q, (b, t, add) => {
    b.innerHTML = `<div class="grid g3"><section class="card span2"><div class="card-head">${ic('cloud')}<h3>ผลลัพธ์</h3><span class="badge b-blue">${t.resp.length}&nbsp;คำตอบ</span><button class="btn btn-ghost btn-sm" id="fs" style="margin-left:auto">เต็มจอ</button></div><div class="cloud" id="cloud"></div></section><section class="card card-pad"><h3 class="mb">ทดลองส่งคำตอบ</h3><form id="wf" class="row"><input class="input grow" id="w" maxlength="30" placeholder="พิมพ์คำตอบสั้น ๆ"><button class="btn btn-primary">ส่ง</button></form><p class="small muted-text mt-s">นักศึกษาสแกน QR แล้วพิมพ์คำตอบจากมือถือ</p></section></div>`;
    const draw = () => { const words = {}; t.resp.forEach(r => { const w = String(r.t || '').trim(); if (w) words[w] = (words[w] || 0) + 1; }); const max = Math.max(1, ...Object.values(words));
      $('#cloud', b).innerHTML = Object.entries(words).sort((a, c) => c[1] - a[1]).map(([w, n]) => `<span style="font-size:${16 + n / max * 40}px" title="${n} คำตอบ">${esc(w)}</span>`).join('') || '<span class="muted-text" style="font-size:14px">ยังไม่มีคำตอบ</span>'; };
    $('#wf', b).onsubmit = (e) => { e.preventDefault(); const w = $('#w', b).value.trim(); if (!w) return; if (add({ t: w })) { $('#w', b).value = ''; draw(); b.querySelector('.badge').innerHTML = `${t.resp.length}&nbsp;คำตอบ`; } };
    $('#fs', b).onclick = () => $('#cloud', b).closest('.card').requestFullscreen?.();
    draw();
  }), { nav: '/tools', crumbs: cr('Word Cloud') });

  route('/tools/poll', (v, p, q) => teacherPage('poll', v, q, (b, t, add) => {
    const opts = t.options || [];
    b.innerHTML = `<div class="grid g3"><section class="card card-pad span2"><div class="flex mb" style="justify-content:space-between"><h3>ผลโหวต</h3><span class="badge b-blue" id="pc"></span></div><div id="res"></div></section><section class="card card-pad"><h3 class="mb">ทดลองโหวต</h3><div id="vote" style="display:grid;gap:8px"></div></section></div>`;
    const draw = () => { const cnt = opts.map((_, i) => t.resp.filter(r => r.o === i).length); const tot = cnt.reduce((s, n) => s + n, 0); $('#pc', b).textContent = `${tot} โหวต`;
      $('#res', b).innerHTML = opts.map((o, i) => `<div class="poll-row"><div class="top"><span>${esc(o)}</span><b class="mono">${cnt[i]} · ${(tot ? cnt[i] / tot * 100 : 0).toFixed(0)}%</b></div><div class="progress"><i style="width:${tot ? cnt[i] / tot * 100 : 0}%;background:${ACC[i % ACC.length]}"></i></div></div>`).join('');
      $('#vote', b).innerHTML = opts.map((o, i) => `<button class="btn btn-ghost" data-i="${i}" style="justify-content:flex-start" ${t.open === false ? 'disabled' : ''}>${esc(o)}</button>`).join('');
      $$('[data-i]', b).forEach(x => x.onclick = () => { if (add({ o: +x.dataset.i })) draw(); }); };
    draw();
  }), { nav: '/tools', crumbs: cr('Live Poll') });

  route('/tools/board', (v, p, q) => teacherPage('board', v, q, (b, t, add) => {
    const cats = t.cats && t.cats.length ? t.cats : [];
    b.innerHTML = `<form id="nf" class="row mb"><input class="input grow" id="tt" maxlength="140" placeholder="เพิ่มไอเดีย">${cats.length ? `<select class="input" id="cc" style="width:auto">${cats.map((c, i) => `<option value="${i}">${esc(c)}</option>`).join('')}</select>` : ''}<button class="btn btn-primary">${ic('plus')}เพิ่มโน้ต</button></form>${cats.length ? `<div class="flex small mb" style="gap:14px;flex-wrap:wrap">${cats.map((c, i) => `<span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${ACC[i % ACC.length]};margin-right:6px"></i>${esc(c)} (${t.resp.filter(r => (r.c || 0) === i).length})</span>`).join('')}</div>` : ''}<div class="grid g4" id="wall"></div>`;
    const draw = () => { $('#wall', b).innerHTML = t.resp.map((n, i) => `<div class="card card-pad" style="border-top:4px solid ${ACC[(n.c || 0) % ACC.length]};min-height:110px;position:relative"><p>${esc(n.t)}</p>${n.n ? `<p class="small muted-text mt-s">${esc(n.n)}</p>` : ''}<button class="icon-btn" data-d="${i}" style="position:absolute;right:6px;bottom:6px" aria-label="ลบโน้ต">${ic('x')}</button></div>`).join('') || '<div class="card empty" style="grid-column:1/-1">ยังไม่มีไอเดีย</div>';
      $$('[data-d]', b).forEach(x => x.onclick = () => { t.resp.splice(+x.dataset.d, 1); save(); draw(); }); };
    $('#nf', b).onsubmit = (e) => { e.preventDefault(); const s = $('#tt', b).value.trim(); if (!s) return; if (add({ t: s, c: cats.length ? +$('#cc', b).value : 0 })) { $('#tt', b).value = ''; draw(); } };
    draw();
  }), { nav: '/tools', crumbs: cr('Brainstorm Board') });

  route('/tools/livewall', (v, p, q) => teacherPage('livewall', v, q, (b, t, add) => {
    let mod = true;
    b.innerHTML = `<div class="grid g3"><section class="card span2 live-wall" id="wall"><div class="card-head">${ic('wall')}<h3>ข้อความบนจอ</h3><span class="badge b-blue" id="cnt"></span><button class="btn btn-ghost btn-sm" id="fs" style="margin-left:auto">เต็มจอ</button></div><div class="lw-feed" id="feed"></div></section><section class="card card-pad"><h3 class="mb">ทดลองส่งข้อความ</h3><form id="mf"><div class="field"><label for="n">ชื่อ (เว้นว่างได้)</label><input class="input" id="n" maxlength="20"></div><div class="field"><label for="tx">ข้อความ</label><textarea class="input" id="tx" maxlength="140" style="min-height:80px"></textarea><div class="help"><span id="len">0</span>/140</div></div><button class="btn btn-primary" style="width:100%">ส่งขึ้นจอ</button></form><label class="flex small mt"><input type="checkbox" id="mod" checked> กรองคำไม่สุภาพอัตโนมัติ</label></section></div>`;
    const draw = () => { const show = t.resp.filter(m => !m.hide); $('#cnt', b).textContent = `${show.length} ข้อความ`;
      $('#feed', b).innerHTML = t.resp.map((m, i) => [m, i]).reverse().map(([m, i]) => { const n = m.n || 'ไม่ระบุชื่อ'; return `<div class="lw-msg ${m.hide ? 'is-hidden' : ''}" style="--c:${COL[n.length % COL.length]}"><div class="flex" style="justify-content:space-between"><b>${esc(n)}</b><span class="small muted-text">${fmtTime(m.at)}</span></div><p>${esc(m.t)}</p><button class="icon-btn" data-h="${i}" title="${m.hide ? 'แสดง' : 'ซ่อน'}">${ic(m.hide ? 'eye' : 'x')}</button></div>`; }).join('') || '<div class="empty">ยังไม่มีข้อความ</div>';
      $$('[data-h]', b).forEach(x => x.onclick = () => { const m = t.resp[+x.dataset.h]; m.hide = !m.hide; save(); draw(); }); };
    $('#tx', b).oninput = (e) => { $('#len', b).textContent = e.target.value.length; };
    $('#mod', b).onchange = (e) => { mod = e.target.checked; };
    $('#mf', b).onsubmit = (e) => { e.preventDefault(); const s = $('#tx', b).value.trim(); if (!s) return; const hide = mod && BAD.test(s);
      if (add({ n: $('#n', b).value.trim().slice(0, 20), t: s, hide })) { if (hide) toast('ข้อความถูกซ่อนเพราะมีคำไม่เหมาะสม', 'err'); $('#tx', b).value = ''; $('#len', b).textContent = 0; draw(); } };
    $('#fs', b).onclick = () => $('#wall', b).requestFullscreen?.();
    draw();
  }), { nav: '/tools', crumbs: cr('แชตสด (Live Wall)') });

  /* ---------- หน้าของนักศึกษา (สแกน QR) ---------- */
  route('/l/:id', (root, { id }) => {
    const t = (D().liveTopics || []).find(x => x.id === id); const X = t && TYPES[t.type];
    const shell = (body) => `<div class="public"><div class="brand"><div class="brand-mark">SPU</div><div><div class="brand-name">SmartClass</div><div class="brand-sub">${X ? esc(X.name) : 'กิจกรรมสด'}</div></div></div><div class="public-card" style="width:min(560px,100%)"><div class="head"><h2>${esc(t ? t.title : 'ไม่พบกิจกรรม')}</h2>${t && t.courseId ? `<p>${esc(courseLabel(t.courseId))}</p>` : ''}</div><div class="body">${body}</div></div></div>`;
    if (!t) { root.innerHTML = shell('<div class="empty">ลิงก์นี้ไม่ถูกต้องหรือถูกลบแล้ว</div>'); return; }
    if (t.open === false) { root.innerHTML = shell(`<div class="empty">${ic('lock')}<h3>ปิดรับ${X.verb}แล้ว</h3></div>`); return; }
    const voteKey = 'spu-sc-lv-' + t.id; const voted = t.type === 'poll' && localStorage.getItem(voteKey);
    const done = (msg) => { $('.public-card .body', root).innerHTML = `<div class="success"><div class="ring">${ic('check')}</div><h3>${msg}</h3><p class="muted-text mt-s">ดูผลบนจอหน้าห้อง</p>${t.type !== 'poll' ? '<button class="btn btn-ghost mt" id="again">ส่งอีก</button>' : ''}</div>`; const a = $('#again', root); if (a) a.onclick = () => window.SC.render(); };
    const push = (r) => { t.resp = t.resp || []; t.resp.push({ ...r, at: new Date().toISOString() }); save(); };
    const form = {
      wordcloud: `<form id="lf"><div class="field"><label for="w">คำตอบของคุณ (สั้น ๆ)</label><input class="input" id="w" maxlength="30" autocomplete="off"></div><button class="btn btn-primary btn-lg" style="width:100%">ส่งคำตอบ</button></form>`,
      poll: voted ? '<div class="success"><div class="ring">' + ic('check') + '</div><h3>คุณโหวตแล้ว</h3><p class="muted-text mt-s">ดูผลบนจอหน้าห้อง</p></div>' : `<form id="lf"><div style="display:grid;gap:10px">${(t.options || []).map((o, i) => `<label class="btn btn-ghost btn-lg" style="justify-content:flex-start;gap:10px"><input type="radio" name="o" value="${i}"> ${esc(o)}</label>`).join('')}</div><div class="error-text" id="le"></div><button class="btn btn-primary btn-lg mt" style="width:100%">โหวต</button></form>`,
      board: `<form id="lf"><div class="field"><label for="w">ไอเดียของคุณ</label><textarea class="input" id="w" maxlength="140" rows="3"></textarea></div>${(t.cats || []).length ? `<div class="field"><label for="c">หมวด</label><select class="input" id="c">${t.cats.map((c, i) => `<option value="${i}">${esc(c)}</option>`).join('')}</select></div>` : ''}<button class="btn btn-primary btn-lg" style="width:100%">ส่งไอเดีย</button></form>`,
      livewall: `<form id="lf"><div class="field"><label for="n">ชื่อ (เว้นว่างได้)</label><input class="input" id="n" maxlength="20"></div><div class="field"><label for="w">ข้อความ</label><textarea class="input" id="w" maxlength="140" rows="3"></textarea></div><button class="btn btn-primary btn-lg" style="width:100%">ส่งขึ้นจอ</button></form>`,
    }[t.type];
    root.innerHTML = shell(form);
    const f = $('#lf', root); if (!f) return;
    f.onsubmit = (e) => { e.preventDefault();
      if (t.type === 'poll') { const sel = f.querySelector('input[name="o"]:checked'); if (!sel) { $('#le', root).textContent = 'กรุณาเลือก 1 ตัวเลือก'; return; } push({ o: +sel.value }); localStorage.setItem(voteKey, '1'); done('โหวตเรียบร้อย'); return; }
      const w = $('#w', root).value.trim(); if (!w) return;
      if (t.type === 'wordcloud') push({ t: w.slice(0, 30) });
      else if (t.type === 'board') push({ t: w.slice(0, 140), c: $('#c', root) ? +$('#c', root).value : 0 });
      else push({ n: $('#n', root).value.trim().slice(0, 20), t: w.slice(0, 140), hide: BAD.test(w) });
      done('ส่งเรียบร้อย'); };
  }, { public: true });
})();
