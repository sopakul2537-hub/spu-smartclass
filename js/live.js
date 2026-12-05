/* กิจกรรมสด: Word Cloud, Live Poll, Brainstorm Board, แชตสด
   อาจารย์สร้างหัวข้อเอง (ผูกกับรายวิชาได้) เก็บไว้ใช้ซ้ำ และให้นักศึกษาตอบผ่าน QR ที่หน้า #/l/<id> */
(function () {
  const { ic, $, $$, esc, fmtTime, uid, toast, modal, confirmBox, qrModal, qrSVG, D, route, pageHead, save } = window.SC;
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
  const TC = { wordcloud: '#2563C9', poll: '#0EA5A4', board: '#F59E0B', livewall: '#E11D48' };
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


  /* ---------- ผลย้อนหลังของหัวข้อ: สรุป + ตารางคำตอบ + ส่งออก ---------- */
  const dt = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }); };
  function summary(t) {
    const r = t.resp || [], n = r.length || 1;
    if (t.type === 'poll') return { head: ['ตัวเลือก', 'จำนวนโหวต', 'ร้อยละ'], rows: (t.options || []).map((o, i) => { const c = r.filter(x => x.o === i).length; return [o, c, +(c / n * 100).toFixed(1)]; }) };
    if (t.type === 'wordcloud') { const m = {}; r.forEach(x => { const w = String(x.t || '').trim().replace(/\s+/g, ' '); if (w) m[w] = (m[w] || 0) + 1; }); return { head: ['คำตอบ', 'จำนวน', 'ร้อยละ'], rows: Object.entries(m).sort((a, b) => b[1] - a[1]).map(([w, c]) => [w, c, +(c / n * 100).toFixed(1)]) }; }
    if (t.type === 'board') { const cs = t.cats && t.cats.length ? t.cats : ['ไอเดีย']; return { head: ['หมวด', 'จำนวนไอเดีย', 'ร้อยละ'], rows: cs.map((c, i) => { const k = r.filter(x => (x.c || 0) === i).length; return [c, k, +(k / n * 100).toFixed(1)]; }) }; }
    const m = {}; r.forEach(x => { const k = String(x.t || '').trim().replace(/\s+/g, ' '); if (k) m[k.toLowerCase()] = m[k.toLowerCase()] ? [m[k.toLowerCase()][0], m[k.toLowerCase()][1] + 1] : [k, 1]; }); return { head: ['ข้อความ', 'จำนวนคนที่ส่ง', 'ร้อยละ'], rows: Object.values(m).sort((a, b) => b[1] - a[1]).map(([w, c]) => [w, c, +(c / n * 100).toFixed(1)]) };
  }
  function respRows(t) {
    const r = t.resp || [];
    if (t.type === 'poll') return [['ลำดับ', 'วันเวลา', 'ตัวเลือกที่โหวต'], ...r.map((x, i) => [i + 1, dt(x.at), (t.options || [])[x.o] || ''])];
    if (t.type === 'wordcloud') return [['ลำดับ', 'วันเวลา', 'คำตอบ'], ...r.map((x, i) => [i + 1, dt(x.at), x.t])];
    if (t.type === 'board') return [['ลำดับ', 'วันเวลา', 'หมวด', 'ไอเดีย'], ...r.map((x, i) => [i + 1, dt(x.at), (t.cats || [])[x.c || 0] || '', x.t])];
    return [['ลำดับ', 'วันเวลา', 'ข้อความ', 'สถานะ'], ...r.map((x, i) => [i + 1, dt(x.at), x.t, x.hide ? 'ซ่อน' : 'แสดง'])];
  }
  async function copyTxt(s) { try { await navigator.clipboard.writeText(s); } catch (e) { } toast('คัดลอกผลแล้ว วางใน Excel, LINE หรือเอกสารได้เลย'); }
  window.SC.liveResults = function resultsModal(t) {
    const X = TYPES[t.type], r = t.resp || [], sm = summary(t), rows = respRows(t);
    const ts = r.map(x => +new Date(x.at)).filter(Boolean).sort((a, b) => a - b);
    const max = Math.max(1, ...sm.rows.map(x => +x[1] || 0));
    const fn = `ผล${X.name.replace(/\s*\(.*\)/, '')}-${t.title.slice(0, 30).replace(/[\\/:*?"<>|]/g, '')}`;
    modal({ title: 'ผลกิจกรรม ' + X.name, wide: true, body: `<div class="lr">
      <div class="lr-head" style="--a:${TC[t.type]}"><span class="lr-ico">${ic(X.icon)}</span><div><h3>${esc(t.title)}</h3><p class="small muted-text">${esc(courseLabel(t.courseId))} · ${t.open === false ? 'ปิดรับแล้ว' : 'เปิดรับอยู่'}</p></div></div>
      <div class="lr-stats"><div><b>${r.length}</b><span>${X.verb}ทั้งหมด</span></div><div><b>${ts.length ? dt(ts[0]) : '–'}</b><span>คำตอบแรก</span></div><div><b>${ts.length ? dt(ts[ts.length - 1]) : '–'}</b><span>คำตอบล่าสุด</span></div></div>
      ${r.length ? `<h4 class="lr-h">สรุปผล</h4><div class="lr-sum">${sm.rows.slice(0, 15).map(x => `<div class="lr-row"><span class="lr-l">${esc(x[0])}</span><span class="lr-bar"><i style="width:${(+x[1] || 0) / max * 100}%;background:${TC[t.type]}"></i></span><b>${x[1]}</b>${x[2] !== '' ? `<small>${x[2]}%</small>` : ''}</div>`).join('')}${sm.rows.length > 15 ? `<p class="small muted-text">และอีก ${sm.rows.length - 15} คำ (ดูทั้งหมดในไฟล์ Excel)</p>` : ''}</div>
      <h4 class="lr-h">${X.verb}ทั้งหมด (${r.length})</h4><div class="table-wrap lr-tbl"><table class="tbl"><thead><tr>${rows[0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).reverse().map(x => `<tr>${x.map((c, k) => `<td class="${k ? 'wrap' : 'num mono'}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="small muted-text mt-s">กิจกรรมนี้ไม่เก็บชื่อผู้ตอบ เพื่อให้นักศึกษากล้าตอบตรง ๆ</p>` : `<div class="empty">${ic(X.icon)}<p>ยังไม่มี${X.verb}ในหัวข้อนี้</p></div>`}</div>`,
      foot: `<a class="btn btn-ghost" href="#/tools/${t.type}?t=${t.id}" data-close>${ic('screen')}เปิดขึ้นจอ</a><span class="grow"></span><button class="btn btn-ghost" id="lrCp" ${r.length ? '' : 'disabled'}>${ic('copy')}คัดลอกสรุป</button><button class="btn btn-ghost" id="lrSx" ${r.length ? '' : 'disabled'}>${ic('download')}Excel สรุปผล</button><button class="btn btn-primary" id="lrXp" ${r.length ? '' : 'disabled'}>${ic('download')}Excel คำตอบทั้งหมด</button>`,
      onMount: (el) => {
        el.querySelector('#lrCp').onclick = () => copyTxt(`${X.name}: ${t.title}\n${courseLabel(t.courseId)} · ${r.length} ${X.verb}\n\n` + sm.rows.map(x => `${x[0]}\t${x[1]}${x[2] !== '' ? '\t' + x[2] + '%' : ''}`).join('\n'));
        el.querySelector('#lrSx').onclick = () => window.SC.exportRows(fn + '-สรุป', [sm.head.filter(Boolean), ...sm.rows.map(x => x.slice(0, sm.head.filter(Boolean).length))]);
        el.querySelector('#lrXp').onclick = () => window.SC.exportRows(fn, rows);
      } });
  };
  /* ---------- รายการหัวข้อในหน้ากิจกรรมในชั้นเรียน ---------- */
  let filt = '';
  window.SC.liveTopicsPanel = (host, only) => {
    if (!host) return;
    const draw = () => {
      const all = topics().filter(t => !only || t.type === only);
      const xs = all.filter(t => !filt || t.courseId === filt || (filt === '_all' && !t.courseId));
      const cs = [...new Set(all.map(t => t.courseId).filter(Boolean))];
      host.innerHTML = `<section class="card mb lt-panel"><div class="card-head">${ic('sparkles')}<h3>${only ? 'หัวข้อ ' + TYPES[only].name + ' ทั้งหมดของฉัน' : 'หัวข้อกิจกรรมสดของฉัน'}</h3><select class="input input-sm" id="ltf" style="width:auto;margin-left:auto"><option value="">ทุกหัวข้อ (${all.length})</option>${cs.map(c => `<option value="${c}" ${filt === c ? 'selected' : ''}>${esc(courseLabel(c))}</option>`).join('')}<option value="_all" ${filt === '_all' ? 'selected' : ''}>ใช้ได้ทุกรายวิชา</option></select>${window.SC.viewToggle('livetopics')}<button class="btn btn-primary btn-sm" id="ltn">${ic('plus')}สร้างหัวข้อ</button></div>
        ${xs.length && window.SC.viewOf('livetopics') === 'grid' ? `<div class="grid g3 card-pad">${xs.map(t => `<article class="card"><div class="card-pad"><div class="flex mb"><span class="badge b-grey">${TYPES[t.type].name}</span>${t.open === false ? '<span class="badge b-grey">ปิดรับ</span>' : '<span class="badge b-ok">เปิดรับ</span>'}</div><h3><a href="#/tools/${t.type}?t=${t.id}" style="color:inherit">${esc(t.title)}</a></h3><p class="small muted-text mt-s">${esc(courseLabel(t.courseId))} · ตอบแล้ว ${(t.resp || []).length}</p></div><div class="toolbar" style="border-top:1px solid var(--line-soft);border-bottom:0"><a class="btn btn-primary btn-sm" href="#/tools/${t.type}?t=${t.id}">เปิดใช้</a><span class="grow"></span><button class="btn btn-ghost btn-sm" data-lr="${t.id}">${ic('poll')}ดูผล</button><button class="icon-btn" data-lq="${t.id}" title="QR ให้นักศึกษา">${ic('qr')}</button><button class="icon-btn" data-le="${t.id}" title="แก้ไข">${ic('edit')}</button><button class="icon-btn" data-ld="${t.id}" title="ลบ">${ic('trash')}</button></div></article>`).join('')}</div>` : xs.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>หัวข้อ</th><th>กิจกรรม</th><th>รายวิชา</th><th class="num">ตอบแล้ว</th><th>สถานะ</th><th class="num">จัดการ</th></tr></thead><tbody>${xs.map(t => `<tr><td class="wrap"><a href="#/tools/${t.type}?t=${t.id}"><b>${esc(t.title)}</b></a></td><td><span class="badge b-grey">${TYPES[t.type].name}</span></td><td class="small">${esc(courseLabel(t.courseId))}</td><td class="num mono">${(t.resp || []).length}</td><td>${t.open === false ? '<span class="badge b-grey">ปิดรับ</span>' : '<span class="badge b-ok">เปิดรับ</span>'}</td><td class="actions-cell"><a class="btn btn-primary btn-sm" href="#/tools/${t.type}?t=${t.id}">เปิดใช้</a><button class="btn btn-ghost btn-sm" data-lr="${t.id}">${ic('poll')}ดูผล</button><button class="icon-btn" data-lq="${t.id}" title="QR ให้นักศึกษา">${ic('qr')}</button><button class="icon-btn" data-le="${t.id}" title="แก้ไข">${ic('edit')}</button><button class="icon-btn" data-ld="${t.id}" title="ลบ">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div>`
          : `<div class="empty">${ic('sparkles')}<p>ยังไม่มีหัวข้อ กด "สร้างหัวข้อ" เพื่อตั้งคำถามของคุณเอง</p></div>`}</section>`;
      $('#ltf', host).onchange = (e) => { filt = e.target.value; draw(); }; window.SC.bindView(host, draw);
      $('#ltn', host).onclick = () => topicForm(null, only || 'wordcloud', (t) => { location.hash = `/tools/${t.type}?t=${t.id}`; });
      $$('[data-lq]', host).forEach(b => b.onclick = () => { const t = byId(b.dataset.lq); qrModal(t.title, `${TYPES[t.type].name} · ${courseLabel(t.courseId)}`, shareHash(t)); });
      $$('[data-lr]', host).forEach(b => b.onclick = () => window.SC.liveResults(byId(b.dataset.lr)));
      $$('[data-le]', host).forEach(b => b.onclick = () => topicForm(byId(b.dataset.le), null, draw));
      $$('[data-ld]', host).forEach(b => b.onclick = async () => { const t = byId(b.dataset.ld); if (await confirmBox('ลบหัวข้อ', `ลบ “${esc(t.title)}” และคำตอบ ${(t.resp || []).length} รายการ`, 'ลบ')) { D().liveTopics = topics().filter(x => x !== t); save(); draw(); } });
    };
    draw();
  };

  /* ---------- หน้าใช้งานของอาจารย์ ---------- */
  const cr = (t) => () => `<a href="#/tools">กิจกรรมในชั้นเรียน</a> / <b>${t}</b>`;
  const DESC = { wordcloud: 'นักศึกษาพิมพ์คำตอบสั้น ๆ คำที่ตอบซ้ำกันมากจะตัวใหญ่ขึ้นบนจอ', poll: 'นักศึกษาเลือกตัวเลือกจากมือถือ ผลโหวตเป็นกราฟขึ้นจอทันที', board: 'นักศึกษาส่งไอเดียเป็นโน้ต แยกตามหมวด ช่วยระดมความคิดทั้งห้อง', livewall: 'นักศึกษาส่งคำถามหรือความเห็นขึ้นจอโดยไม่แสดงชื่อ ข้อความที่เหมือนกันรวมเป็นอันเดียว อาจารย์ซ่อนข้อความที่ไม่เหมาะสมได้' };
  const TPL = {
    wordcloud: [{ title: 'คำเดียวที่อธิบายบทเรียนวันนี้' }, { title: 'สิ่งที่ยังสงสัยจากบทนี้ (ตอบสั้น ๆ)' }, { title: 'คุณคาดหวังอะไรจากรายวิชานี้' }],
    poll: [{ title: 'วันนี้เข้าใจเนื้อหามากแค่ไหน', options: ['เข้าใจทั้งหมด', 'เข้าใจเกือบทั้งหมด', 'ยังงงบางส่วน', 'ยังไม่เข้าใจ'] }, { title: 'ความเร็วในการสอนวันนี้', options: ['ช้าไป', 'พอดี', 'เร็วไป'] }, { title: 'รูปแบบงานกลุ่มที่อยากทำ', options: ['รายงาน', 'นำเสนอหน้าห้อง', 'คลิปวิดีโอ', 'โปสเตอร์'] }],
    board: [{ title: 'วิเคราะห์ SWOT ของธุรกิจกรณีศึกษา', cats: ['จุดแข็ง', 'จุดอ่อน', 'โอกาส', 'อุปสรรค'] }, { title: 'ทบทวนรายวิชา: เริ่มทำ / หยุดทำ / ทำต่อ', cats: ['เริ่มทำ', 'หยุดทำ', 'ทำต่อ'] }, { title: 'ไอเดียโครงงานกลุ่ม', cats: ['ไอเดียหลัก', 'ต้นทุนต่ำ', 'ระยะยาว'] }],
    livewall: [{ title: 'ถาม–ตอบระหว่างเรียน' }, { title: 'ความรู้สึกหลังเรียนวันนี้' }, { title: 'คำถามที่อยากถามวิทยากร' }],
  };
  const joinURL = (t) => window.SC.baseURL() + (window.SC.wsHash ? window.SC.wsHash(shareHash(t)) : shareHash(t));
  const shortJoin = (t) => joinURL(t).replace(/^https?:\/\//, '').replace(/\?w=.*$/, '');
  async function copyLink(s) { try { await navigator.clipboard.writeText(s); } catch (e) { } toast('คัดลอกลิงก์แล้ว'); }
  let liveTimer = 0;
  const BODY = {};
  const isNew = (r) => Date.now() - new Date(r.at) < 6000 ? ' new' : '';
  const cloudOn = () => !!(window.SC.cloud && window.SC.cloud.liveReady && window.SC.cloud.liveReady());
  const NOCLOUD = `<div class="lv-warn">${ic('lock')}<span><b>ยังไม่ได้เข้าสู่ระบบคลาวด์</b> QR นี้ใช้ได้เฉพาะในเครื่องนี้ นักศึกษาที่สแกนจะเห็นว่า "ไม่พบกิจกรรม" <a href="#/settings">ไปเข้าสู่ระบบคลาวด์ที่หน้าตั้งค่า</a></span></div>`;
  const openShow = (t) => { const w = window.open(location.href.split('#')[0] + '#/show/' + t.id, 'spu-show-' + t.id, 'popup,width=1280,height=760'); if (!w) location.hash = '/show/' + t.id; };

  function landing(type, v) {
    const X = TYPES[type];
    v.innerHTML = pageHead({ title: X.name, back: '/tools' }) + `<section class="card lv-hero" style="--a:${TC[type]}">
      <div class="lv-hico">${ic(X.icon)}</div><h2>${X.name}</h2><p class="lv-hd">${DESC[type]}</p>
      <ol class="lv-steps"><li><b>1</b><span>ตั้งคำถามหรือหัวข้อ</span></li><li><b>2</b><span>นักศึกษาสแกน QR บนจอ</span></li><li><b>3</b><span>${X.verb}ขึ้นจอทันที</span></li></ol>
      <button class="btn btn-primary btn-lg" id="tnew">${ic('plus')}สร้างหัวข้อของฉัน</button>
      <div class="lv-tpl"><span class="small">หรือเริ่มเร็วจากตัวอย่าง</span><div>${TPL[type].map((x, i) => `<button class="lv-chip" data-tpl="${i}">${esc(x.title)}</button>`).join('')}</div></div></section>`;
    $('#tnew', v).onclick = () => topicForm(null, type, (n) => { location.hash = `/tools/${n.type}?t=${n.id}`; });
    $$('[data-tpl]', v).forEach(b => b.onclick = () => { const x = TPL[type][+b.dataset.tpl]; const t = { id: uid('lt'), type, courseId: '', open: true, resp: [], at: new Date().toISOString(), ...JSON.parse(JSON.stringify(x)) }; topics().unshift(t); save(); toast('สร้างหัวข้อจากตัวอย่างแล้ว แก้ไขได้ภายหลัง'); location.hash = `/tools/${type}?t=${t.id}`; });
  }

  function teacherPage(type, v, q, body) {
    clearInterval(liveTimer);
    const list = topics().filter(t => t.type === type);
    const t = byId(q.t) && byId(q.t).type === type ? byId(q.t) : list[0];
    const X = TYPES[type];
    if (!t) return landing(type, v);
    t.resp = t.resp || [];
    const picker = `<select class="input" id="tsel" aria-label="เลือกหัวข้อ">${list.map(x => `<option value="${x.id}" ${x === t ? 'selected' : ''}>${esc(x.title)}${x.courseId ? ' · ' + esc(courseLabel(x.courseId)) : ''}</option>`).join('')}<option value="_new">+ สร้างหัวข้อใหม่</option></select>`;
    const reDraw = () => teacherPage(type, v, { t: t.id }, body);
    const open = t.open !== false;
    v.innerHTML = pageHead({ title: X.name, sub: esc(courseLabel(t.courseId)), back: '/tools', actions: `<button class="btn btn-ghost" id="tedit">${ic('edit')}แก้ไขหัวข้อ</button><button class="btn btn-ghost" id="qr">${ic('qr')}QR</button><button class="btn btn-primary" id="show">${ic('screen')}เปิดจอแสดงผล</button>` }) + (cloudOn() ? '' : NOCLOUD) +
      `<div class="lv-layout" style="--a:${TC[type]}">
        <section class="lv-stage lv-${type}" id="lvS">
          <div class="lv-top"><span class="lv-kind">${ic(X.icon)}${X.name}</span><span class="lv-on ${open ? '' : 'off'}">${open ? 'กำลังเปิดรับ' + X.verb : 'ปิดรับ' + X.verb + 'แล้ว'}</span><span class="grow"></span><span class="lv-cnt"><b id="lvN">0</b> ${X.verb}</span><button class="lv-fs" id="lvFs" title="เต็มจอ" aria-label="เต็มจอ">${ic('screen')}</button></div>
          <h2 class="lv-q">${esc(t.title)}</h2>
          <div class="lv-body" id="lbody"></div>
          <div class="lv-foot"><span class="lv-mqr">${qrSVG(joinURL(t), 92, { logo: false })}</span><span><b>สแกนเพื่อร่วมกิจกรรม</b><br>${esc(shortJoin(t))}</span></div>
        </section>
        <aside class="lv-side">
          <section class="card wh-panel lv-join"><div class="wh-ph"><h3>${ic('qr')}ให้นักศึกษาเข้าร่วม</h3></div>
            <button class="lv-qr" id="qrBig" title="แสดง QR ขนาดใหญ่">${qrSVG(joinURL(t), 200)}</button>
            <div class="lv-url"><span title="${esc(joinURL(t))}">${esc(shortJoin(t))}</span><button class="btn btn-soft btn-sm" id="cpy">${ic('copy')}คัดลอก</button></div>
            <button class="btn ${open ? 'btn-ghost' : 'btn-primary'} lv-tog" id="tog">${open ? ic('lock') + 'ปิดรับ' + X.verb : ic('check') + 'เปิดรับ' + X.verb}</button>
            <p class="small muted-text lv-hint" id="lvSync"></p></section>
          <section class="card wh-panel"><div class="wh-ph"><h3>${ic('sparkles')}หัวข้อ</h3></div>${picker}
            <div class="lv-meta"><span>สร้างเมื่อ ${esc(new Date(t.at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }))}</span><button class="btn btn-ghost btn-sm" id="clr">${ic('trash')}ล้าง${X.verb}</button></div><button class="btn btn-soft lv-res" id="lvRes">${ic('poll')}ดูผลและส่งออก Excel</button></section>
          <section class="card wh-panel lv-try"><div class="wh-ph"><h3>${ic('edit')}ทดลองส่ง${X.verb}</h3></div><div id="ltry"></div></section>
        </aside>
      </div><div id="ltp" class="mt"></div>`;
    $('#tsel', v).onchange = (e) => { if (e.target.value === '_new') { e.target.value = t.id; topicForm(null, type, (n) => { location.hash = `/tools/${n.type}?t=${n.id}`; }); } else location.hash = `/tools/${type}?t=${e.target.value}`; };
    $('#tedit').onclick = () => topicForm(t, null, (n) => { if (n.type !== type) location.hash = `/tools/${n.type}?t=${n.id}`; else reDraw(); });
    const big = () => qrModal(t.title, `${X.name} · ${courseLabel(t.courseId)}`, shareHash(t));
    $('#qr').onclick = big; $('#show').onclick = () => openShow(t); $('#qrBig', v).onclick = big;
    $('#cpy', v).onclick = () => copyLink(joinURL(t));
    $('#lvRes', v).onclick = () => window.SC.liveResults(t);
    $('#tog', v).onclick = () => { t.open = !open; save(); reDraw(); toast(t.open ? 'เปิดรับแล้ว' : 'ปิดรับแล้ว'); };
    $('#clr', v).onclick = async () => { if (!t.resp.length) return toast(`ยังไม่มี${X.verb}`); if (await confirmBox('ล้างคำตอบ', `ลบ${X.verb}ทั้งหมด ${t.resp.length} รายการของหัวข้อนี้`, 'ล้าง')) { t.resp = []; save(); reDraw(); } };
    $('#lvFs', v).onclick = () => { const s = $('#lvS', v); if (document.fullscreenElement) document.exitFullscreen(); else s.requestFullscreen?.(); };
    const add = (r) => { if (t.open === false) { toast('ปิดรับแล้ว', 'err'); return false; } if (t.resp.length >= MAX_RESP) { toast('ครบจำนวนสูงสุดแล้ว', 'err'); return false; } t.resp.push({ ...r, at: new Date().toISOString() }); save(); return true; };
    const stage = $('#lbody', v);
    const shown = () => t.resp.filter(r => !r.hide).length;
    const ctl = body(stage, t, add, $('#ltry', v), (n) => { $('#lvN', v).textContent = n == null ? shown() : n; });
    // อัปเดตสด: ดึงคำตอบจากคลาวด์ทุก 2 วินาที แล้ววาดผลใหม่เฉพาะเมื่อมีการเปลี่ยนแปลง
    const cloud = window.SC.cloud; const sig = () => { const x = byId(t.id); return x ? x.resp.length + ':' + x.resp.filter(r => r.hide).length : ''; };
    let last = sig();
    $('#lvSync', v).innerHTML = cloud && cloud.liveReady && cloud.liveReady() ? '<i class="lv-dot"></i>เชื่อมต่อแล้ว ผลขึ้นจออัตโนมัติทุก 2 วินาที' : '<span class="lv-bad">ยังไม่ได้เข้าสู่ระบบคลาวด์ นักศึกษาสแกนแล้วจะไม่พบกิจกรรม</span>';
    liveTimer = setInterval(async () => {
      if (!document.body.contains(stage)) return clearInterval(liveTimer);
      if (document.hidden) return;
      try { if (cloud && cloud.liveReady && cloud.liveReady()) await cloud.pullInbox(); } catch (e) { }
      const cur = byId(t.id); if (!cur) return clearInterval(liveTimer);
      if (cur !== t) return reDraw();
      const s = sig(); if (s !== last) { last = s; ctl.draw(); }
    }, 2000);
    window.SC.liveTopicsPanel($('#ltp', v), type);
  }


  /* ---------- คำตอบซ้ำ: รวมเป็นการ์ดเดียว แสดง ×N และไฮไลต์คำตอบยอดนิยม ---------- */
  const keyOf = (x) => String(x || '').trim().replace(/\s+/g, ' ').toLowerCase();
  // จัดกลุ่มคำตอบที่ข้อความเหมือนกัน (ไม่สนตัวพิมพ์เล็กใหญ่/ช่องว่าง) คืน [{k, t, items, n, last}]
  function groupResp(list) {
    const m = new Map();
    list.forEach(r => { const k = keyOf(r.t); if (!k) return; let g = m.get(k); if (!g) { g = { k, t: String(r.t).trim(), items: [], n: 0, last: '' }; m.set(k, g); } g.items.push(r); g.n++; if (String(r.at) > g.last) g.last = String(r.at); });
    return [...m.values()];
  }
  const topN = (gs) => gs.reduce((a, g) => Math.max(a, g.n), 0);
  const CROWN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z"/></svg>';
  const cntBadge = (n, top) => n > 1 ? `<span class="lv-dup ${top ? 'top' : ''}" title="ตอบเหมือนกัน ${n} คน">${top ? CROWN : ''}×${n}</span>` : '';
  // แถบ "ตอบมากที่สุด" บนจอ แสดงเมื่อมีคำตอบซ้ำอย่างน้อย 2 คน
  function topStrip(items) {
    const xs = items.filter(x => x.n > 0).sort((a, b) => b.n - a.n); if (!xs.length || xs[0].n < 2) return '';
    return `<div class="lv-top3"><span class="lv-tl">${CROWN}ตอบมากที่สุด</span>${xs.filter(x => x.n > 1).slice(0, 3).map((x, i) => `<span class="lv-tc ${i === 0 ? 'first' : ''}"><b>${esc(x.t.length > 40 ? x.t.slice(0, 38) + '…' : x.t)}</b><i>${x.n}</i></span>`).join('')}</div>`;
  }
  const initial = (n) => { const c = String(n || '').replace(/^[เแโใไ]/, '').trim().charAt(0); return c ? esc(c) : ic('user'); };

  BODY.wordcloud = (b, t, add, tryEl, setN) => {
    tryEl.innerHTML = `<form id="wf" class="row"><input class="input grow" id="w" maxlength="30" placeholder="พิมพ์คำตอบสั้น ๆ"><button class="btn btn-primary">ส่ง</button></form><p class="small muted-text mt-s">นักศึกษาพิมพ์คำตอบจากมือถือ คำที่ซ้ำกันจะรวมเป็นคำเดียว</p>`;
    const PAL = ['#93C5FD', '#FDE68A', '#F9A8D4', '#6EE7B7', '#C4B5FD', '#FDBA74', '#FFFFFF'];
    const draw = () => { const words = {}; t.resp.forEach(r => { const w = String(r.t || '').trim(); if (w) words[w] = (words[w] || 0) + 1; }); const es = Object.entries(words).sort((a, c) => c[1] - a[1]); const max = Math.max(1, ...Object.values(words)); setN(t.resp.length);
      if (!es.length) { b.innerHTML = waitBox(t, 'พิมพ์คำตอบสั้น ๆ จากมือถือ'); return; }
      // คำที่ตอบมากที่สุดอยู่กลาง แล้วสลับซ้ายขวา
      const ord = []; es.forEach((x, i) => i % 2 ? ord.push(x) : ord.unshift(x));
      b.innerHTML = topStrip(es.map(([w, n]) => ({ t: w, n }))) + `<div class="lv-cloud">${ord.map(([w, n]) => { const k = es.findIndex(x => x[0] === w); return `<span class="${n === max && max > 1 ? 'lv-wtop' : ''}" style="font-size:${(1 + n / max * 3.2).toFixed(2)}em;color:${PAL[k % PAL.length]}" title="${n} คำตอบ">${esc(w)}${n > 1 ? `<sup>×${n}</sup>` : ''}</span>`; }).join('')}</div>`; };
    $('#wf', tryEl).onsubmit = (e) => { e.preventDefault(); const w = $('#w', tryEl).value.trim(); if (!w) return; if (add({ t: w })) { $('#w', tryEl).value = ''; draw(); } };
    draw(); return { draw };
  };
  route('/tools/wordcloud', (v, p, q) => teacherPage('wordcloud', v, q, BODY.wordcloud), { nav: '/tools', crumbs: cr('Word Cloud') });

  BODY.poll = (b, t, add, tryEl, setN) => {
    const opts = t.options || [];
    const draw = () => { const cnt = opts.map((_, i) => t.resp.filter(r => r.o === i).length); const tot = cnt.reduce((s, n) => s + n, 0), top = Math.max(...cnt); setN(tot);
      b.innerHTML = (tot ? '' : `<p class="lv-wait1">${ic('qr')}สแกน QR ที่มุมขวาเพื่อเริ่มโหวต</p>`) + `<div class="lv-poll">${opts.map((o, i) => { const pc = tot ? cnt[i] / tot * 100 : 0; return `<div class="lv-pr ${tot && cnt[i] === top ? 'lead' : ''}" style="--c:${ACC[i % ACC.length]}"><div class="lv-pt"><span class="lv-pk">${String.fromCharCode(65 + i)}</span><span class="lv-po">${esc(o)}${tot && cnt[i] === top ? `<span class="lv-dup top">${CROWN}มากที่สุด</span>` : ''}</span><b>${pc.toFixed(0)}%</b><small>${cnt[i]} โหวต</small></div><div class="lv-pb"><i style="width:${pc}%"></i></div></div>`; }).join('')}</div>`;
      tryEl.innerHTML = `<div class="lv-vote">${opts.map((o, i) => `<button class="btn btn-ghost" data-i="${i}" ${t.open === false ? 'disabled' : ''}><span class="lv-pk" style="--c:${ACC[i % ACC.length]}">${String.fromCharCode(65 + i)}</span>${esc(o)}</button>`).join('')}</div>`;
      $$('[data-i]', tryEl).forEach(x => x.onclick = () => { if (add({ o: +x.dataset.i })) draw(); }); };
    draw(); return { draw };
  };
  route('/tools/poll', (v, p, q) => teacherPage('poll', v, q, BODY.poll), { nav: '/tools', crumbs: cr('Live Poll') });

  BODY.board = (b, t, add, tryEl, setN) => {
    const cats = t.cats && t.cats.length ? t.cats : [];
    tryEl.innerHTML = `<form id="nf"><textarea class="input" id="tt" maxlength="140" rows="2" placeholder="เพิ่มไอเดีย"></textarea><div class="row mt-s">${cats.length ? `<select class="input grow" id="cc">${cats.map((c, i) => `<option value="${i}">${esc(c)}</option>`).join('')}</select>` : '<span class="grow"></span>'}<button class="btn btn-primary">${ic('plus')}เพิ่มโน้ต</button></div></form>`;
    const note = (g, top) => { const n0 = g.items[g.items.length - 1]; const names = [...new Set(g.items.map(x => x.n).filter(Boolean))];
      return `<div class="lv-note${isNew({ at: g.last })}${g.n > 1 && g.n === top ? ' is-top' : ''}" style="--c:${ACC[(n0.c || 0) % ACC.length]}"><p>${esc(g.t)}</p>${cntBadge(g.n, g.n > 1 && g.n === top)}${names.length ? `<small>${esc(names.slice(0, 3).join(', '))}${names.length > 3 ? ' +' + (names.length - 3) : ''}</small>` : ''}<button class="lv-x" data-d="${esc(g.k)}" data-c="${n0.c || 0}" aria-label="ลบโน้ต"${g.n > 1 ? ` title="ลบทั้ง ${g.n} โน้ตที่ซ้ำกัน"` : ''}>${ic('x')}</button></div>`; };
    const sortG = (gs) => gs.sort((x, y) => y.n - x.n || (y.last > x.last ? 1 : -1));
    const draw = () => { setN(t.resp.length);
      if (!t.resp.length) { b.innerHTML = waitBox(t, 'ส่งไอเดียเป็นโน้ตจากมือถือ'); return; }
      const all = groupResp(t.resp), top = topN(all);
      if (cats.length) b.innerHTML = topStrip(all) + `<div class="lv-cols" style="--n:${cats.length}">${cats.map((c, i) => { const xs = t.resp.filter(r => (r.c || 0) === i); return `<div class="lv-col" style="--c:${ACC[i % ACC.length]}"><div class="lv-ch">${esc(c)}<b>${xs.length}</b></div><div class="lv-notes">${sortG(groupResp(xs)).map(g => note(g, top)).join('')}</div></div>`; }).join('')}</div>`;
      else b.innerHTML = topStrip(all) + `<div class="lv-grid">${sortG(all).map(g => note(g, top)).join('')}</div>`;
      $$('[data-d]', b).forEach(x => x.onclick = () => { const k = x.dataset.d, c = +x.dataset.c; t.resp = t.resp.filter(r => !(keyOf(r.t) === k && (!cats.length || (r.c || 0) === c))); const cur = byId(t.id); if (cur) cur.resp = t.resp; save(); draw(); }); };
    $('#nf', tryEl).onsubmit = (e) => { e.preventDefault(); const s = $('#tt', tryEl).value.trim(); if (!s) return; if (add({ t: s, c: cats.length ? +$('#cc', tryEl).value : 0 })) { $('#tt', tryEl).value = ''; draw(); } };
    draw(); return { draw };
  };
  route('/tools/board', (v, p, q) => teacherPage('board', v, q, BODY.board), { nav: '/tools', crumbs: cr('Brainstorm Board') });

  BODY.livewall = (b, t, add, tryEl, setN) => {
    let mod = true;
    tryEl.innerHTML = `<form id="mf"><textarea class="input" id="tx" maxlength="140" rows="2" placeholder="ข้อความ"></textarea><div class="row mt-s"><label class="flex small grow"><input type="checkbox" id="mod" checked> กรองคำไม่สุภาพ</label><span class="small muted-text"><span id="len">0</span>/140</span><button class="btn btn-primary">ส่งขึ้นจอ</button></div></form>`;
    const draw = () => { setN();
      if (!t.resp.length) { b.innerHTML = waitBox(t, 'ส่งคำถามหรือความเห็นขึ้นจอ'); return; }
      const vis = groupResp(t.resp.filter(m => !m.hide)), hid = groupResp(t.resp.filter(m => m.hide)), top = topN(vis);
      const bub = (g, hidden) => { const isTop = !hidden && g.n > 1 && g.n === top; const sz = hidden ? 1 : 1 + Math.min(g.n - 1, 6) * .12;
        return `<span class="lv-bub${isNew({ at: g.last })}${hidden ? ' is-hidden' : ''}${isTop ? ' is-top' : ''}" style="--c:${COL[g.k.length % COL.length]};font-size:${sz.toFixed(2)}em">${esc(g.t)}${cntBadge(g.n, isTop)}<button class="lv-x" data-h="${esc(g.k)}" data-hid="${hidden ? 1 : 0}" title="${hidden ? 'แสดง' : 'ซ่อน'}${g.n > 1 ? ' (ทั้ง ' + g.n + ' ข้อความ)' : ''}">${ic(hidden ? 'eye' : 'x')}</button></span>`; };
      const ord = (gs) => gs.sort((x, y) => y.n - x.n || (y.last > x.last ? 1 : -1));
      b.innerHTML = topStrip(vis) + `<div class="lv-bubs">${ord(vis).map(g => bub(g, false)).join('')}</div>${hid.length ? `<div class="lv-hidrow"><span>ซ่อนแล้ว ${hid.reduce((a, g) => a + g.n, 0)}</span>${hid.map(g => bub(g, true)).join('')}</div>` : ''}`;
      $$('[data-h]', b).forEach(x => x.onclick = () => { const k = x.dataset.h, was = x.dataset.hid === '1'; t.resp.forEach(m => { if (keyOf(m.t) === k && !!m.hide === was) m.hide = !was; }); save(); draw(); }); };
    $('#tx', tryEl).oninput = (e) => { $('#len', tryEl).textContent = e.target.value.length; };
    $('#mod', tryEl).onchange = (e) => { mod = e.target.checked; };
    $('#mf', tryEl).onsubmit = (e) => { e.preventDefault(); const s = $('#tx', tryEl).value.trim(); if (!s) return; const hide = mod && BAD.test(s);
      if (add({ t: s, hide })) { if (hide) toast('ข้อความถูกซ่อนเพราะมีคำไม่เหมาะสม', 'err'); $('#tx', tryEl).value = ''; $('#len', tryEl).textContent = 0; draw(); } };
    draw(); return { draw };
  };
  route('/tools/livewall', (v, p, q) => teacherPage('livewall', v, q, BODY.livewall), { nav: '/tools', crumbs: cr('แชตสด (Live Wall)') });

  // หน้ารอคำตอบแรก: QR ใหญ่กลางจอ
  function waitBox(t, what) { return `<div class="lv-wait"><div class="lv-wqr">${qrSVG(joinURL(t), 240)}</div><div><h3>สแกนเพื่อเริ่มเลย</h3><p>${what}</p><ol><li>เปิดกล้องโทรศัพท์</li><li>สแกน QR</li><li>${esc(TYPES[t.type].verb)}จะขึ้นจอนี้ทันที</li></ol><code>${esc(shortJoin(t))}</code></div></div>`; }


  /* ---------- จอแสดงผล (เปิดเป็นหน้าต่างแยก ลากไปจอโปรเจกเตอร์) ---------- */
  route('/show/:id', (root, { id }) => {
    clearInterval(liveTimer);
    if (!sessionStorage.getItem('spu-sc-session')) { root.innerHTML = `<div class="public"><div class="public-card" style="width:min(460px,100%)"><div class="body"><div class="empty">${ic('lock')}<h3>เปิดจอแสดงผลจากหน้ากิจกรรมสด</h3><p class="muted-text">เข้าสู่ระบบแล้วกดปุ่ม "เปิดจอแสดงผล"</p><a class="btn btn-primary mt" href="#/tools">ไปหน้ากิจกรรมในชั้นเรียน</a></div></div></div></div>`; return; }
    const t = byId(id); if (!t) { root.innerHTML = '<div class="public"><div class="public-card"><div class="body"><div class="empty">ไม่พบหัวข้อนี้</div></div></div></div>'; return; }
    t.resp = t.resp || []; const X = TYPES[t.type]; document.title = X.name + ' · จอแสดงผล';
    root.innerHTML = `<div class="lv-show" style="--a:${TC[t.type]}"><section class="lv-stage lv-${t.type} is-show" id="lvS">
      <div class="lv-top"><span class="lv-kind">${ic(X.icon)}${X.name}</span><span class="lv-on ${t.open === false ? 'off' : ''}">${t.open === false ? 'ปิดรับ' + X.verb + 'แล้ว' : 'กำลังเปิดรับ' + X.verb}</span><span class="grow"></span><span class="lv-cnt"><b id="lvN">0</b> ${X.verb}</span><button class="lv-fs" id="lvFs" title="เต็มจอ (F)" aria-label="เต็มจอ">${ic('screen')}</button></div>
      <h2 class="lv-q">${esc(t.title)}</h2><div class="lv-body" id="lbody"></div>
      <div class="lv-foot"><span class="lv-mqr">${qrSVG(joinURL(t), 110, { logo: false })}</span><span><b>สแกนเพื่อร่วมกิจกรรม</b><br>${esc(shortJoin(t))}</span></div>
      ${cloudOn() ? '' : `<div class="lv-showwarn">ยังไม่ได้เข้าสู่ระบบคลาวด์ คำตอบจากมือถือนักศึกษาจะยังไม่ขึ้นจอนี้</div>`}</section></div>`;
    const stage = $('#lbody', root), setN = (n) => { $('#lvN', root).textContent = n == null ? t.resp.filter(r => !r.hide).length : n; };
    const ctl = BODY[t.type](stage, t, () => false, document.createElement('div'), setN);
    const fs = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); };
    $('#lvFs', root).onclick = fs;
    document.onkeydown = (e) => { if (!/^#\/show\//.test(location.hash)) { document.onkeydown = null; return; } if (e.key === 'f' || e.key === 'F') fs(); };
    const sig = () => { const x = byId(id); return x ? x.resp.length + ':' + x.resp.filter(r => r.hide).length + ':' + x.open + ':' + x.title : ''; };
    let last = sig();
    liveTimer = setInterval(async () => {
      if (!document.body.contains(stage)) return clearInterval(liveTimer);
      try { if (cloudOn()) await window.SC.cloud.pullInbox(); } catch (e) { }
      const cur = byId(id); if (!cur) return clearInterval(liveTimer);
      const s2 = sig(); if (cur !== t || s2 !== last) { if (cur !== t || cur.title !== t.title || cur.open !== t.open) return window.SC.render(); last = s2; ctl.draw(); }
    }, 2000);
  }, { public: true });

  /* ---------- หน้าของนักศึกษา (สแกน QR) ---------- */
  route('/l/:id', (root, { id }) => {
    const t = (D().liveTopics || []).find(x => x.id === id); const X = t && TYPES[t.type];
    const shell = (body) => `<div class="public"><div class="brand"><div class="brand-mark">SPU</div><div><div class="brand-name">SmartClass</div><div class="brand-sub">${X ? esc(X.name) : 'กิจกรรมสด'}</div></div></div><div class="public-card" style="width:min(560px,100%)"><div class="head"><h2>${esc(t ? t.title : 'ไม่พบกิจกรรม')}</h2>${t && t.courseId ? `<p>${esc(courseLabel(t.courseId))}</p>` : ''}</div><div class="body">${body}</div></div></div>`;
    if (!t) { const noWs = !/[?&]w=/.test(location.href) && !sessionStorage.getItem('spu-sc-ws'); root.innerHTML = shell(noWs ? `<div class="empty">${ic('lock')}<h3>ลิงก์นี้ยังไม่ได้เชื่อมกับห้องเรียนออนไลน์</h3><p class="muted-text">แจ้งอาจารย์ให้เข้าสู่ระบบคลาวด์ที่หน้าตั้งค่าของ SmartClass แล้วเปิด QR ใหม่ จากนั้นสแกนอีกครั้ง</p></div>` : '<div class="empty">ไม่พบกิจกรรมนี้ อาจถูกลบแล้ว หรืออาจารย์เพิ่งสร้าง ลองสแกนใหม่อีกครั้งในอีกสักครู่</div>'); return; }
    if (t.open === false) { root.innerHTML = shell(`<div class="empty">${ic('lock')}<h3>ปิดรับ${X.verb}แล้ว</h3></div>`); return; }
    const voteKey = 'spu-sc-lv-' + t.id; const voted = t.type === 'poll' && localStorage.getItem(voteKey);
    const done = (msg) => { $('.public-card .body', root).innerHTML = `<div class="success"><div class="ring">${ic('check')}</div><h3>${msg}</h3><p class="muted-text mt-s">ดูผลบนจอหน้าห้อง</p>${t.type !== 'poll' ? '<button class="btn btn-ghost mt" id="again">ส่งอีก</button>' : ''}</div>`; const a = $('#again', root); if (a) a.onclick = () => window.SC.render(); };
    const push = (r) => { t.resp = t.resp || []; t.resp.push({ ...r, at: new Date().toISOString() }); save(); };
    const form = {
      wordcloud: `<form id="lf"><div class="field"><label for="w">คำตอบของคุณ (สั้น ๆ)</label><input class="input" id="w" maxlength="30" autocomplete="off"></div><button class="btn btn-primary btn-lg" style="width:100%">ส่งคำตอบ</button></form>`,
      poll: voted ? '<div class="success"><div class="ring">' + ic('check') + '</div><h3>คุณโหวตแล้ว</h3><p class="muted-text mt-s">ดูผลบนจอหน้าห้อง</p></div>' : `<form id="lf"><div style="display:grid;gap:10px">${(t.options || []).map((o, i) => `<label class="btn btn-ghost btn-lg" style="justify-content:flex-start;gap:10px"><input type="radio" name="o" value="${i}"> ${esc(o)}</label>`).join('')}</div><div class="error-text" id="le"></div><button class="btn btn-primary btn-lg mt" style="width:100%">โหวต</button></form>`,
      board: `<form id="lf"><div class="field"><label for="w">ไอเดียของคุณ</label><textarea class="input" id="w" maxlength="140" rows="3"></textarea></div>${(t.cats || []).length ? `<div class="field"><label for="c">หมวด</label><select class="input" id="c">${t.cats.map((c, i) => `<option value="${i}">${esc(c)}</option>`).join('')}</select></div>` : ''}<button class="btn btn-primary btn-lg" style="width:100%">ส่งไอเดีย</button></form>`,
      livewall: `<form id="lf"><div class="field"><label for="w">ข้อความของคุณ (ไม่แสดงชื่อผู้ส่ง)</label><textarea class="input" id="w" maxlength="140" rows="3"></textarea></div><button class="btn btn-primary btn-lg" style="width:100%">ส่งขึ้นจอ</button></form>`,
    }[t.type];
    root.innerHTML = shell(form);
    const f = $('#lf', root); if (!f) return;
    f.onsubmit = (e) => { e.preventDefault();
      if (t.type === 'poll') { const sel = f.querySelector('input[name="o"]:checked'); if (!sel) { $('#le', root).textContent = 'กรุณาเลือก 1 ตัวเลือก'; return; } push({ o: +sel.value }); localStorage.setItem(voteKey, '1'); done('โหวตเรียบร้อย'); return; }
      const w = $('#w', root).value.trim(); if (!w) return;
      if (t.type === 'wordcloud') push({ t: w.slice(0, 30) });
      else if (t.type === 'board') push({ t: w.slice(0, 140), c: $('#c', root) ? +$('#c', root).value : 0 });
      else push({ t: w.slice(0, 140), hide: BAD.test(w) });
      done('ส่งเรียบร้อย'); };
  }, { public: true });
})();
