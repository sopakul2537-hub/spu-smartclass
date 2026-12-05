/* พื้นที่เสริมการสอน: เครื่องมือในชั้นเรียน กิจกรรม ฟอร์ม ผลงาน */
(function () {
  const { ic, $, $$, esc, fmtDate, fmtTime, fmtDT, today, uid, nowLocal, toast, modal, confirmBox, qrModal, exportRows, parseCSV, D, course, courseStudents, route, go, render, pageHead, save } = window.SC;
  const back = (h, t, sub = '', actions = '') => pageHead({ title: t, sub, back: h, actions });
  const ACC = ['#2563C9', '#0EA5A4', '#F59E0B', '#E11D48', '#7C3AED', '#16A34A', '#0284C7', '#EA580C'];

  /* ---------- กิจกรรมในชั้นเรียน (เมนูเดียว ไม่มีหน้ารวมซ้ำกับแถบด้านข้าง) ---------- */
  route('/tools/classroom', () => { location.replace('#/tools'); }, { nav: '/tools' });
  route('/tools', (v) => {
    const live = [['wordcloud', 'cloud', 'Word Cloud', 'รวมคำตอบสั้นเป็นภาพกลุ่มคำ'], ['poll', 'poll', 'Live Poll', 'โหวตตัวเลือกและดูผลทันที'], ['board', 'wall', 'Brainstorm Board', 'ระดมความคิดด้วยโน้ต'], ['livewall', 'megaphone', 'แชตสด (Live Wall)', 'ข้อความขึ้นจอสด พร้อมซ่อนข้อความ'], ['examclock', 'clock', 'นาฬิกาจับเวลาสอบ', 'เวลาปัจจุบันและเวลาที่เหลือแบบเต็มจอ']];
    const games = [['wheel', 'shuffle', 'วงล้อสุ่ม', 'สุ่มชื่อหรือหัวข้อ ไม่ซ้ำได้'], ['box', 'gift', 'กล่องสุ่ม', 'จับฉลากทีละรายการ'], ['groups', 'users', 'สุ่มกลุ่ม', 'แบ่งกลุ่มสมดุลจากรายชื่อ'], ['scoreboard', 'trophy', 'กระดานคะแนนทีม', 'นับคะแนนแข่งขันในห้อง'], ['timer', 'timer', 'นาฬิกากิจกรรม', 'จับเวลาถอยหลังแบบเต็มจอ'], ['sanook', 'trophy', 'SPU SANOOK', 'เกมตอบคำถามแข่งเป็นทีมบนจอใหญ่'], ['flags', 'globe', 'ทายธงชาติ', 'ดูธงแล้วเลือกชื่อประเทศให้ถูก'], ['words', 'bulb', 'เกมภาษา', 'เรียงตัวอักษรเป็นคำศัพท์ภาษาอังกฤษ']];
    const tile = ([k, i, t, s], n) => `<a class="card mini-tool" href="#/tools/${k}" style="text-decoration:none;color:inherit"><div class="ic" style="background:${ACC[n % ACC.length]}">${ic(i)}</div><div><h3 style="font-size:15px">${t}</h3><p class="small muted-text">${s}</p></div></a>`;
    v.innerHTML = pageHead({ title: 'กิจกรรมในชั้นเรียน', sub: 'กิจกรรมสด เครื่องมือสุ่ม และเกมสำหรับใช้ในห้องเรียน' }) + `<div id="ltp"></div><h3 class="mb">เริ่มกิจกรรมสด</h3><div class="grid g3 mb">${live.map(tile).join('')}</div><h3 class="mb mt">เครื่องมือสุ่มและเกม</h3><div class="grid g3">${games.map((x, i) => tile(x, i + 3)).join('')}</div>`;
    if (window.SC.liveTopicsPanel) window.SC.liveTopicsPanel($('#ltp', v));
  }, { nav: '/tools', crumbs: () => '<b>กิจกรรมในชั้นเรียน</b>' });
  const cr = (t) => () => `<a href="#/tools">กิจกรรมในชั้นเรียน</a> / <b>${t}</b>`;

  function namesFrom(cid) { return cid ? courseStudents(cid).map(s => s.name) : []; }
  const courseOpts = () => `<option value="">— ใส่รายการเอง —</option>` + D().courses.map(c => `<option value="${c.id}">${esc(c.code)} กลุ่ม ${esc(c.section)}</option>`).join('');

  /* Word Cloud, Live Poll, Brainstorm Board และแชตสด อยู่ใน js/live.js (สร้างหัวข้อเองได้) */

  /* ---------- Wheel ---------- */
  route('/tools/wheel', (v) => {
    let items = ['หัวข้อที่ 1', 'หัวข้อที่ 2', 'หัวข้อที่ 3', 'หัวข้อที่ 4', 'หัวข้อที่ 5', 'หัวข้อที่ 6']; let picked = []; let rot = 0; let spinning = false;
    v.innerHTML = back('/tools', 'วงล้อสุ่ม') + `<div class="grid g2"><section class="card card-pad"><div class="wheel-wrap"><div class="wheel-pointer"></div><canvas id="cv" width="680" height="680"></canvas></div><div class="result-big mt" id="res" aria-live="polite"></div><div class="row mt" style="justify-content:center"><button class="btn btn-primary btn-lg" id="spin">${ic('shuffle')}หมุนวงล้อ</button><button class="btn btn-ghost" id="reset">เริ่มรอบใหม่</button></div></section>
      <section class="card card-pad"><div class="field"><label>ดึงรายชื่อจากรายวิชา</label><select class="input" id="src">${courseOpts()}</select></div><div class="field"><label>รายการ (หนึ่งบรรทัดต่อหนึ่งรายการ)</label><textarea class="input" id="list" style="min-height:180px"></textarea></div><label class="flex small"><input type="checkbox" id="noRep" checked> สุ่มไม่ซ้ำ (นำรายการที่ถูกเลือกออก)</label><h3 class="mt mb" style="font-size:14px">ถูกเลือกแล้ว</h3><div class="chips" id="picked"></div></section></div>`;
    const cv = $('#cv'); const ctx = cv.getContext('2d');
    const remaining = () => $('#noRep').checked ? items.filter(x => !picked.includes(x)) : items;
    const drawWheel = () => { const its = remaining(); const n = its.length; ctx.clearRect(0, 0, 680, 680); if (!n) { ctx.fillStyle = '#EAF0F7'; ctx.beginPath(); ctx.arc(340, 340, 330, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#5B6B82'; ctx.font = '28px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ไม่มีรายการคงเหลือ', 340, 350); return; }
      const step = Math.PI * 2 / n; its.forEach((t, i) => { ctx.beginPath(); ctx.moveTo(340, 340); ctx.arc(340, 340, 330, i * step - Math.PI / 2, (i + 1) * step - Math.PI / 2); ctx.fillStyle = ACC[i % ACC.length]; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.save(); ctx.translate(340, 340); const ang = i * step + step / 2; ctx.rotate(ang - Math.PI / 2); ctx.fillStyle = '#fff'; ctx.font = `600 ${n > 20 ? 16 : 24}px "IBM Plex Sans Thai",sans-serif`; const lbl = t.length > 18 ? t.slice(0, 17) + '…' : t; if (ang > Math.PI) { ctx.rotate(Math.PI); ctx.textAlign = 'left'; ctx.fillText(lbl, -310, 8); } else { ctx.textAlign = 'right'; ctx.fillText(lbl, 310, 8); } ctx.restore(); });
      ctx.beginPath(); ctx.arc(340, 340, 44, 0, Math.PI * 2); ctx.fillStyle = '#0B1F3A'; ctx.fill(); };
    const sync = () => { $('#list').value = items.join('\n'); $('#picked').innerHTML = picked.map(p => `<span class="chip">${esc(p)}</span>`).join('') || '<span class="small muted-text">–</span>'; drawWheel(); };
    $('#list').oninput = () => { items = $('#list').value.split('\n').map(s => s.trim()).filter(Boolean); picked = picked.filter(p => items.includes(p)); $('#picked').innerHTML = picked.map(p => `<span class="chip">${esc(p)}</span>`).join(''); drawWheel(); };
    $('#src').onchange = (e) => { if (e.target.value) { items = namesFrom(e.target.value); picked = []; rot = 0; cv.style.transition = 'none'; cv.style.transform = 'rotate(0)'; sync(); } };
    $('#noRep').onchange = drawWheel;
    $('#reset').onclick = () => { picked = []; $('#res').textContent = ''; cv.style.transition = 'none'; rot = 0; cv.style.transform = 'rotate(0)'; sync(); };
    $('#spin').onclick = () => { if (spinning) return; const its = remaining(); if (!its.length) { toast('ไม่มีรายการคงเหลือ กด “เริ่มรอบใหม่”', 'err'); return; } spinning = true; $('#res').textContent = '';
      const idx = Math.floor(Math.random() * its.length); const step = 360 / its.length; const target = 360 - (idx * step + step / 2);
      cv.style.transition = 'none'; cv.style.transform = `rotate(${rot % 360}deg)`; void cv.offsetWidth; rot = (rot % 360) + 360 * 6 + ((target - rot % 360) + 360) % 360; cv.style.transition = ''; cv.style.transform = `rotate(${rot}deg)`;
      setTimeout(() => { spinning = false; const w = its[idx]; $('#res').textContent = '🎉 ' + w; if ($('#noRep').checked) { picked.push(w); rot = 0; cv.style.transition = 'none'; cv.style.transform = 'rotate(0)'; } $('#picked').innerHTML = picked.map(p => `<span class="chip">${esc(p)}</span>`).join(''); if ($('#noRep').checked) drawWheel(); }, 4300); };
    sync();
  }, { nav: '/tools', crumbs: cr('วงล้อสุ่ม') });

  /* ---------- Random box ---------- */
  route('/tools/box', (v) => {
    let items = ['คำถามข้อ 1', 'คำถามข้อ 2', 'คำถามข้อ 3', 'คำถามข้อ 4', 'คำถามข้อ 5']; let out = [];
    v.innerHTML = back('/tools', 'กล่องสุ่ม') + `<div class="grid g2"><section class="card card-pad" style="text-align:center"><div class="ic" style="width:120px;height:120px;border-radius:28px;margin:10px auto;background:linear-gradient(135deg,var(--blue-400),var(--navy-700));display:grid;place-items:center;color:#fff" id="boxIc">${ic('gift').replace('class="svg ', 'style="width:60px;height:60px" class="svg ')}</div><div class="result-big mt" id="res" aria-live="polite">กดเพื่อจับฉลาก</div><div class="row mt" style="justify-content:center"><button class="btn btn-primary btn-lg" id="draw">จับฉลาก</button><button class="btn btn-ghost" id="reset">เริ่มรอบใหม่</button></div><p class="small muted-text mt" id="left"></p></section><section class="card card-pad"><div class="field"><label>ดึงรายชื่อจากรายวิชา</label><select class="input" id="src">${courseOpts()}</select></div><div class="field"><label>รายการ</label><textarea class="input" id="list" style="min-height:160px"></textarea></div><h3 class="mb" style="font-size:14px">รายการทั้งหมด</h3><div class="chips" id="chips"></div></section></div>`;
    const sync = () => { $('#chips').innerHTML = items.map(i => `<span class="chip ${out.includes(i) ? 'out' : ''}">${esc(i)}</span>`).join(''); $('#left').textContent = `คงเหลือ ${items.filter(i => !out.includes(i)).length} จาก ${items.length}`; };
    $('#list').value = items.join('\n'); $('#list').oninput = () => { items = $('#list').value.split('\n').map(s => s.trim()).filter(Boolean); out = out.filter(o => items.includes(o)); sync(); };
    $('#src').onchange = (e) => { if (e.target.value) { items = namesFrom(e.target.value); out = []; $('#list').value = items.join('\n'); sync(); } };
    $('#draw').onclick = () => { const rem = items.filter(i => !out.includes(i)); if (!rem.length) { $('#res').textContent = 'หมดแล้ว'; return; } let n = 0; const t = setInterval(() => { $('#res').textContent = rem[Math.floor(Math.random() * rem.length)]; if (++n > 14) { clearInterval(t); const w = rem[Math.floor(Math.random() * rem.length)]; $('#res').textContent = '🎁 ' + w; out.push(w); sync(); } }, 70); };
    $('#reset').onclick = () => { out = []; $('#res').textContent = 'กดเพื่อจับฉลาก'; sync(); };
    sync();
  }, { nav: '/tools', crumbs: cr('กล่องสุ่ม') });

  /* ---------- Random groups ---------- */
  route('/tools/groups', (v) => {
    let result = [];
    v.innerHTML = back('/tools', 'สุ่มกลุ่ม') + `<div class="grid g3"><section class="card card-pad"><div class="field"><label>ดึงรายชื่อจากรายวิชา</label><select class="input" id="src">${courseOpts()}</select></div><div class="field"><label>รายชื่อ (หนึ่งบรรทัดต่อคน หรือวางจาก Excel)</label><textarea class="input" id="list" style="min-height:220px" placeholder="สมชาย ใจดี&#10;สมหญิง รักเรียน"></textarea><div class="help" id="cnt"></div></div><div class="row-2"><div class="field"><label>แบ่งโดย</label><select class="input" id="by"><option value="groups">จำนวนกลุ่ม</option><option value="size">จำนวนคนต่อกลุ่ม</option></select></div><div class="field"><label>จำนวน</label><input class="input" type="number" id="n" min="1" value="5"></div></div><p class="small muted-text" id="est"></p><div class="row mt-s"><button class="btn btn-primary grow" id="go">${ic('shuffle')}สุ่มกลุ่ม</button><button class="btn btn-ghost" id="copy" disabled>${ic('copy')}คัดลอกผล</button></div></section><section class="span2"><div class="grid g3" id="out"><div class="card empty" style="grid-column:1/-1">${ic('users')}<p>ผลการสุ่มจะแสดงที่นี่</p></div></div></section></div>`;
    const names = () => [...new Set($('#list').value.split('\n').map(s => s.split('\t').filter(Boolean).join(' ').trim()).filter(Boolean))];
    const est = () => { const N = names().length; const n = Math.max(1, +$('#n').value || 1); const g = $('#by').value === 'groups' ? n : Math.ceil(N / n); $('#cnt').textContent = `${N} คน (ตัดบรรทัดที่ซ้ำกันทุกตัวอักษรแล้ว)`; $('#est').textContent = N ? `ได้ ${g} กลุ่ม กลุ่มละประมาณ ${Math.floor(N / g)}–${Math.ceil(N / g)} คน` : ''; };
    ['list', 'n', 'by'].forEach(id => $('#' + id).oninput = est);
    $('#src').onchange = (e) => { if (e.target.value) { $('#list').value = courseStudents(e.target.value).map(x => x.id + ' ' + x.name).join('\n'); est(); } };
    $('#go').onclick = () => { const N = names(); if (!N.length) { toast('กรุณาใส่รายชื่อ', 'err'); return; } const n = Math.max(1, +$('#n').value || 1); const g = Math.min(N.length, $('#by').value === 'groups' ? n : Math.ceil(N.length / n));
      const sh = [...N]; for (let i = sh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; }
      result = Array.from({ length: g }, () => []); sh.forEach((x, i) => result[i % g].push(x));
      $('#out').innerHTML = result.map((m, i) => `<div class="card group-card" style="border-top:4px solid ${ACC[i % ACC.length]}"><h4>กลุ่ม ${i + 1}<span class="badge b-grey" style="margin-left:auto">${m.length} คน</span></h4>${m.map((x, k) => `<div class="member"><span class="id">${k + 1}.</span><span>${esc(x)}</span></div>`).join('')}</div>`).join(''); $('#copy').disabled = false; };
    $('#copy').onclick = () => { const t = result.map((m, i) => `กลุ่ม ${i + 1} (${m.length} คน)\n` + m.map((x, k) => `${k + 1}. ${x}`).join('\n')).join('\n\n'); navigator.clipboard?.writeText(t); toast('คัดลอกผลแล้ว'); };
    est();
  }, { nav: '/tools', crumbs: cr('สุ่มกลุ่ม') });

  /* ---------- Scoreboard ---------- */
  route('/tools/scoreboard', (v) => {
    const teams = [['ทีมน้ำเงิน', 0], ['ทีมฟ้า', 0], ['ทีมทอง', 0], ['ทีมเขียว', 0]];
    const draw = () => { const mx = Math.max(...teams.map(t => t[1])); $('#sb').innerHTML = teams.map((t, i) => `<div class="card card-pad" style="text-align:center;border-top:5px solid ${ACC[i]}"><h3>${esc(t[0])} ${t[1] === mx && mx > 0 ? '🏆' : ''}</h3><div class="timer-face" style="font-size:64px;padding:10px 0">${t[1]}</div><div class="row" style="justify-content:center"><button class="btn btn-ghost" data-i="${i}" data-d="-1">−1</button><button class="btn btn-primary" data-i="${i}" data-d="1">+1</button><button class="btn btn-soft" data-i="${i}" data-d="5">+5</button></div></div>`).join(''); $$('[data-i]').forEach(b => b.onclick = () => { teams[b.dataset.i][1] = Math.max(0, teams[b.dataset.i][1] + +b.dataset.d); draw(); }); };
    v.innerHTML = back('/tools', 'กระดานคะแนนทีม', '', `<button class="btn btn-ghost" id="rst">รีเซ็ตคะแนน</button>`) + `<div class="grid g4" id="sb"></div>`;
    $('#rst').onclick = () => { teams.forEach(t => t[1] = 0); draw(); }; draw();
  }, { nav: '/tools', crumbs: cr('กระดานคะแนนทีม') });

  /* ---------- Timer ---------- */
  route('/tools/timer', (v) => {
    let total = 300, left = 300, t = null;
    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    v.innerHTML = back('/tools', 'นาฬิกากิจกรรม') + `<section class="card card-pad" id="tc"><div class="row" style="justify-content:center">${[1, 3, 5, 10, 15, 30].map(m => `<button class="btn btn-soft btn-sm" data-m="${m}">${m} นาที</button>`).join('')}</div><div class="timer-face" id="face" aria-live="off">05:00</div><div class="progress" style="max-width:560px;margin:0 auto"><i id="bar" style="width:100%"></i></div><div class="row mt" style="justify-content:center"><button class="btn btn-primary btn-lg" id="ss">เริ่ม</button><button class="btn btn-ghost btn-lg" id="rs">รีเซ็ต</button><button class="btn btn-ghost btn-lg" id="fs">เต็มจอ</button></div></section>`;
    const draw = () => { $('#face').textContent = fmt(left); $('#bar').style.width = (left / total * 100) + '%'; $('#face').style.color = left <= 10 ? 'var(--bad)' : ''; };
    const stop = () => { clearInterval(t); t = null; $('#ss').textContent = 'เริ่ม'; };
    $$('[data-m]').forEach(b => b.onclick = () => { stop(); total = left = +b.dataset.m * 60; draw(); });
    $('#ss').onclick = () => { if (t) return stop(); if (!left) left = total; $('#ss').textContent = 'หยุด'; t = setInterval(() => { if (!document.body.contains($('#face'))) return clearInterval(t); left--; draw(); if (left <= 0) { stop(); toast('หมดเวลา!'); } }, 1000); };
    $('#rs').onclick = () => { stop(); left = total; draw(); };
    $('#fs').onclick = () => $('#tc').requestFullscreen?.();
    draw();
  }, { nav: '/tools', crumbs: cr('นาฬิกากิจกรรม') });

  /* ---------- Activities ---------- */
  const actStatus = (a) => { const n = nowLocal(); return n < a.start ? ['ยังไม่เปิด', 'b-blue'] : n > a.end ? ['ปิดแล้ว', 'b-grey'] : ['เปิดรับ', 'b-ok']; };
  route('/activities', (v) => {
    const draw = () => { const vw = window.SC.viewOf('activities'); v.innerHTML = back('', 'ลงทะเบียนกิจกรรม', 'กิจกรรมที่จัดแยกจากรายวิชา เปิดรับด้วย QR ตามช่วงเวลา (เวลาประเทศไทย)', `<button class="btn btn-primary" id="new">${ic('plus')}สร้างกิจกรรม</button>`) + window.SC.viewBar('activities', `<span class="small muted-text">ทั้งหมด <b style="color:var(--ink)">${D().activities.length}</b> กิจกรรม</span>`) + (!D().activities.length ? `<div class="card empty">${ic('ticket')}<p>ยังไม่มีกิจกรรม</p></div>` : vw === 'grid' ? `<div class="grid g3">${D().activities.map(a => { const s = actStatus(a); return `<article class="card"><div class="card-pad"><div class="flex mb"><span class="badge ${s[1]}">${s[0]}</span>${a.source === 'import' ? `<span class="badge b-blue">นำเข้า ${a.roster.length} คน</span>` : '<span class="badge b-grey">กรอกเอง</span>'}</div><h3><a href="#/activities/${a.id}" style="color:inherit">${esc(a.name)}</a></h3><p class="small muted-text mt-s">${a.courseCode ? esc(a.courseCode) + ' · ' : ''}${fmtDate(a.date)} · ${fmtTime(a.start)}–${fmtTime(a.end)}</p><p class="small mt-s"><b>${a.regs.length}</b> คนลงทะเบียนแล้ว</p></div><div class="toolbar" style="border-top:1px solid var(--line-soft);border-bottom:0"><a class="btn btn-soft btn-sm" href="#/activities/${a.id}">${ic('eye')}ดูรายละเอียด</a><span class="grow"></span><button class="icon-btn" data-qr="${a.id}" aria-label="QR ลงทะเบียน" title="QR ลงทะเบียน">${ic('qr')}</button></div></article>`; }).join('')}</div>` : `<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>กิจกรรม</th><th>รายวิชา</th><th>วันที่</th><th>ช่วงเวลา</th><th>แหล่งรายชื่อ</th><th>สถานะ</th><th class="num">ลงทะเบียน</th><th>QR</th></tr></thead><tbody>${D().activities.map(a => { const s = actStatus(a); return `<tr><td><a href="#/activities/${a.id}"><b style="font-weight:500">${esc(a.name)}</b></a></td><td class="small">${esc(a.courseCode || '–')}</td><td>${fmtDate(a.date)}</td><td class="small mono">${fmtTime(a.start)}–${fmtTime(a.end)}</td><td>${a.source === 'import' ? `<span class="badge b-blue">นำเข้า ${a.roster.length} คน</span>` : '<span class="badge b-grey">กรอกเอง</span>'}</td><td><span class="badge ${s[1]}">${s[0]}</span></td><td class="num mono">${a.regs.length}</td><td class="num"><button class="icon-btn" data-qr="${a.id}" aria-label="QR ลงทะเบียน" title="QR ลงทะเบียน">${ic('qr')}</button></td></tr>`; }).join('')}</tbody></table></div></section>`);
      window.SC.bindView(v, draw);
      $('#new').onclick = () => actForm(draw);
      $$('[data-qr]').forEach(b => b.onclick = () => { const a = D().activities.find(x => x.id === b.dataset.qr); qrModal(a.name, `${fmtDate(a.date)} · ${fmtTime(a.start)}–${fmtTime(a.end)}`, '#/act/' + a.id); }); };
    draw();
  }, { nav: '/activities', crumbs: () => '<b>ลงทะเบียนกิจกรรม</b>' });

  function actForm(done) {
    modal({ title: 'สร้างกิจกรรม', wide: true, body: `<div class="field"><label>ชื่อกิจกรรม</label><input class="input" id="n"></div><div class="row-2"><div class="field"><label>รหัสวิชา (ถ้ามี)</label><input class="input" id="cc"></div><div class="field"><label>ชื่อรายวิชา (ถ้ามี)</label><input class="input" id="cn"></div></div><div class="field"><label>วันที่</label><input class="input" type="date" id="d" value="${today()}"></div>
      <div class="field"><label>ช่วงเวลาเปิดรับ</label><div class="seg"><button class="on" data-m="now">เปิดทันที</button><button data-m="sched">กำหนดล่วงหน้า</button></div></div><div id="mNow" class="field"><label>เปิดรับ (นาที)</label><input class="input" type="number" id="min" value="30" min="1"></div><div id="mSched" class="row-2 hide"><div class="field"><label>เริ่ม</label><input class="input" type="datetime-local" id="o"></div><div class="field"><label>สิ้นสุด</label><input class="input" type="datetime-local" id="cl"></div></div>
      <div class="field"><label>แหล่งรายชื่อ</label><select class="input" id="src"><option value="self">ให้นักศึกษากรอกรหัสและชื่อเอง</option><option value="import">นำเข้ารายชื่อ (Excel/CSV)</option></select></div><div id="impBox" class="hide"><div class="field"><label>ไฟล์รายชื่อ Excel หรือ CSV (รหัส, ชื่อ) ไม่เกิน 2,000 คน / 5 MB</label><input class="input" type="file" id="f" accept=".xlsx,.xls,.csv,.txt"></div><div id="pv"></div></div><div class="error-text" id="err"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">สร้างกิจกรรม</button>`,
      onMount: (el, close) => { let mode = 'now', roster = [];
        $$('.seg button', el).forEach(x => x.onclick = (e) => { e.preventDefault(); mode = x.dataset.m; $$('.seg button', el).forEach(y => y.classList.toggle('on', y === x)); $('#mNow', el).classList.toggle('hide', mode !== 'now'); $('#mSched', el).classList.toggle('hide', mode === 'now'); });
        $('#src', el).onchange = (e) => $('#impBox', el).classList.toggle('hide', e.target.value !== 'import');
        $('#f', el).onchange = (e) => { const f = e.target.files[0]; if (!f) return; if (f.size > 5 * 1024 * 1024) { $('#pv', el).innerHTML = '<div class="error-text">ไฟล์เกิน 5 MB</div>'; return; } window.SC.fileText(f).then(t => { const rows = parseCSV(t); if (rows.length && !/^\d/.test(rows[0][0])) rows.shift(); const seen = new Set(); let dup = 0, bad = 0; roster = []; for (const r of rows) { const id = (r[0] || '').replace(/\s/g, ''); if (!/^\d{6,12}$/.test(id) || !r[1]) { bad++; continue; } if (seen.has(id)) { dup++; continue; } seen.add(id); roster.push({ id, name: r[1] }); } if (roster.length > 2000) { roster = []; $('#pv', el).innerHTML = '<div class="error-text">เกิน 2,000 คน</div>'; return; } $('#pv', el).innerHTML = `<div class="note">ตรวจแล้ว: ใช้ได้ ${roster.length} คน · ซ้ำ ${dup} · ข้อมูลไม่ถูกต้อง ${bad}</div>`; }); };
        $('#ok', el).onclick = () => { const n = $('#n', el).value.trim(); if (!n) { $('#err', el).textContent = 'กรุณากรอกชื่อกิจกรรม'; return; } let s, e2;
          if (mode === 'now') { s = nowLocal(); const d = new Date(); d.setMinutes(d.getMinutes() + (+$('#min', el).value || 30) - d.getTimezoneOffset()); e2 = d.toISOString().slice(0, 16); } else { s = $('#o', el).value; e2 = $('#cl', el).value; if (!s || !e2 || e2 <= s) { $('#err', el).textContent = 'เวลาสิ้นสุดต้องหลังเวลาเริ่ม'; return; } }
          const src = $('#src', el).value; if (src === 'import' && !roster.length) { $('#err', el).textContent = 'กรุณานำเข้ารายชื่อที่ถูกต้อง'; return; }
          const a = { id: uid('act'), name: n, courseCode: $('#cc', el).value.trim(), courseName: $('#cn', el).value.trim(), date: $('#d', el).value, start: s, end: e2, source: src, roster, regs: [] }; D().activities.unshift(a); save(); close(); toast('สร้างกิจกรรมแล้ว'); done(); qrModal(a.name, `${fmtDate(a.date)} · ${fmtTime(a.start)}–${fmtTime(a.end)}`, '#/act/' + a.id); }; } });
  }

  route('/activities/:id', (v, { id }) => {
    const a = D().activities.find(x => x.id === id); if (!a) { v.innerHTML = '<div class="card empty">ไม่พบกิจกรรม</div>'; return; }
    const draw = () => { const s = actStatus(a); const notYet = a.source === 'import' ? a.roster.filter(r => !a.regs.find(x => x.id === r.id)) : [];
      v.innerHTML = back('/activities', esc(a.name), `${a.courseCode ? esc(a.courseCode) + ' · ' : ''}${fmtDate(a.date)} · ${fmtTime(a.start)}–${fmtTime(a.end)} · <span class="badge ${s[1]}">${s[0]}</span>`, `<button class="btn btn-ghost" id="qr">${ic('qr')}QR</button><button class="btn btn-ghost" id="add">${ic('plus')}บันทึกแทน</button><button class="btn btn-ghost" data-k="csv">${ic('download')}CSV</button><button class="btn btn-primary" data-k="xls">${ic('download')}Excel</button>`) +
        `<div class="grid g3 mb">${[['ลงทะเบียนแล้ว', a.regs.length], ['แหล่งรายชื่อ', a.source === 'import' ? 'นำเข้า ' + a.roster.length + ' คน' : 'กรอกเอง'], ['ยังไม่ลงทะเบียน', a.source === 'import' ? notYet.length : '–']].map(([l, x]) => `<div class="card stat"><div class="label">${l}</div><div class="value">${x}</div></div>`).join('')}</div><section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>#</th><th>รหัส</th><th>ชื่อ–นามสกุล</th><th>เวลา</th><th>ผู้ทำรายการ</th></tr></thead><tbody>${a.regs.map((r, i) => `<tr><td class="mono">${i + 1}</td><td class="mono">${esc(r.id)}</td><td>${esc(r.name)}</td><td class="mono small">${fmtDT(r.at)}</td><td class="small">${r.by === 'self' ? '<span class="muted-text">นักศึกษา</span>' : esc(r.by) + (r.reason ? ' · ' + esc(r.reason) : '')}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">ยังไม่มีผู้ลงทะเบียน</td></tr>'}</tbody></table></div></section>`;
      $('#qr').onclick = () => qrModal(a.name, `${fmtDate(a.date)} · ${fmtTime(a.start)}–${fmtTime(a.end)}`, '#/act/' + a.id);
      $$('[data-k]').forEach(b => b.onclick = () => exportRows('activity-' + a.name, [['ลำดับ', 'รหัสนักศึกษา', 'ชื่อ-นามสกุล', 'เวลา', 'ผู้ทำรายการ', 'เหตุผล'], ...a.regs.map((r, i) => [i + 1, r.id, r.name, fmtDT(r.at), r.by === 'self' ? 'นักศึกษา' : r.by, r.reason || ''])], b.dataset.k));
      $('#add').onclick = () => modal({ title: 'บันทึกลงทะเบียนแทน', body: `<div class="field"><label>รหัสนักศึกษา</label><input class="input" id="sid"></div><div class="field"><label>ชื่อ–นามสกุล</label><input class="input" id="nm"></div><div class="field"><label>เหตุผล</label><select class="input" id="rs"><option>อุปกรณ์มีปัญหา</option><option>เลยเวลาตามนโยบาย</option><option>อื่น ๆ</option></select></div><div class="error-text" id="err"></div>`, foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก</button>`,
        onMount: (el, close) => { $('#sid', el).oninput = (e) => { const r = a.roster.find(x => x.id === e.target.value.trim()); if (r) $('#nm', el).value = r.name; };
          $('#ok', el).onclick = () => { const sid = $('#sid', el).value.trim(); const nm = $('#nm', el).value.trim(); if (!/^\d{6,12}$/.test(sid) || !nm) { $('#err', el).textContent = 'กรอกรหัส (ตัวเลข) และชื่อให้ครบ'; return; } if (a.source === 'import' && !a.roster.find(x => x.id === sid)) { $('#err', el).textContent = 'รหัสนี้ไม่อยู่ในรายชื่อกิจกรรม'; return; } if (a.regs.find(x => x.id === sid)) { $('#err', el).textContent = 'รหัสนี้ลงทะเบียนแล้ว'; return; } a.regs.push({ id: sid, name: nm, at: new Date().toISOString(), by: window.SC.me().name, reason: $('#rs', el).value }); save(); close(); draw(); toast('บันทึกแล้ว'); }; } }); };
    draw();
  }, { nav: '/activities', crumbs: () => '<a href="#/activities">ลงทะเบียนกิจกรรม</a> / <b>รายละเอียด</b>' });

  /* ---------- Forms ---------- */
  const QT = { short: 'ข้อความสั้น', long: 'ข้อความยาว', email: 'อีเมล', number: 'ตัวเลข', single: 'เลือกหนึ่งคำตอบ', multi: 'เลือกหลายคำตอบ', dropdown: 'ดรอปดาวน์', rating: 'ระดับความคิดเห็น (1–5)', date: 'วันที่', time: 'เวลา', section: 'ส่วนแบ่งหน้า' };
  const hasOpts = (t) => ['single', 'multi', 'dropdown'].includes(t);
  function quizScore(f, ans) { let s = 0, max = 0; for (const q of f.questions) { if (!q.points || q.type === 'section') continue; max += +q.points; const a = (ans || {})[q.id]; const t = q.type === 'dropdown' ? 'single' : ['single', 'multi', 'tf', 'short'].includes(q.type) ? q.type : 'short';
    if (t === 'single' || t === 'tf') { if (a != null && String(a).trim() === String(q.answer).trim()) s += +q.points; } else s += window.SC.gradeAnswer({ ...q, type: t }, a); } return { s: Math.round(s * 100) / 100, max: Math.round(max * 100) / 100 }; }
  /* แบบทดสอบนอกรายวิชา: ใช้ห้องสอบเดียวกับข้อสอบในรายวิชา */
  function quizRoom(root, f) {
    const qs = f.questions.filter(q => q.type !== 'section').map(q => ({ ...q, type: q.type === 'dropdown' ? 'single' : ['single', 'multi', 'tf', 'short'].includes(q.type) ? q.type : 'short', options: q.options || [], points: +q.points || 0 }));
    const total = () => Math.round(qs.reduce((s, q) => s + q.points, 0) * 100) / 100;
    const ex = { id: f.id, title: f.title, desc: f.desc, timing: f.timing || 'none', minutes: f.minutes || 30, secPerQ: f.secPerQ, reveal: f.reveal || 'score', shuffleQ: f.shuffleQ, shuffleOpt: f.shuffleOpt, shuffle: f.shuffle, qids: qs.map(q => q.id), status: f.open ? 'open' : 'closed', open: '', close: '', attempts: (f.responses || []).filter(r => r.sid).map(r => ({ sid: r.sid, at: r.at })) };
    const who = (v) => (window.SC.student(v) || {}).name || v;
    window.SC.runExam(root, ex, { head: 'แบบทดสอบ', idLabel: 'ชื่อ–นามสกุล หรือรหัสนักศึกษา', numeric: false, norm: (v) => v.trim().replace(/\s+/g, ' '), check: (v) => v.length < 2 ? 'กรุณากรอกชื่อหรือรหัสนักศึกษา' : '',
      name: who, q: (id) => qs.find(q => q.id === id), total, push: (t) => { f.responses = f.responses || []; f.responses.push({ at: t.at, start: t.start, sid: t.sid, name: who(t.sid), answers: t.answers, flags: t.flags }); }, note: '' });
  }


  /* ---------- แบบทดสอบทั่วไป: สร้างข้อสอบ › คลังข้อสอบ › ผลการสอบ (เหมือนข้อสอบในรายวิชา) ---------- */
  const quizzes = () => D().forms.filter(f => f.quiz);
  const qLaunched = (f) => !!f.open || (f.responses || []).length > 0;
  const qStatus = (f) => f.open ? ['เปิดรับคำตอบ', 'b-ok'] : f.status === 'draft' ? ['ฉบับร่าง', 'b-grey'] : qLaunched(f) ? ['ปิดแล้ว', 'b-grey'] : ['พร้อมเปิดสอบ', 'b-blue'];
  const qTime = (f) => (f.timing || 'none') === 'none' ? 'ไม่จำกัดเวลา' : f.timing === 'perq' ? `ข้อละ ${f.secPerQ || 60} วินาที` : (f.minutes || 30) + ' นาที';
  const qCount = (f) => f.questions.filter(q => q.type !== 'section').length;
  const newQuiz = () => ({ id: uid('f'), title: '', quiz: true, open: false, status: 'draft', timing: 'none', minutes: 30, reveal: 'score', eqPoints: true, questions: [], responses: [] });
  const GB = { id: '_quiz', code: 'แบบทดสอบทั่วไป', name: 'แบบทดสอบทั่วไป', section: '' };
  route('/quizzes', (v, p, q) => {
    q = q || {}; const sub = q.sub || 'create'; const all = quizzes(); const nBank = all.filter(f => !qLaunched(f)).length, nRun = all.filter(qLaunched).length;
    const editing = sub === 'create' && q.e && all.find(f => f.id === q.e);
    const tab = (k, n, t, on) => `<a class="btn btn-sm ${on ? 'btn-primary' : 'btn-ghost'}" href="#/quizzes?sub=${k}" style="border:0"><span class="ex-step">${n}</span>${t}</a>`;
    v.innerHTML = pageHead({ title: 'แบบทดสอบทั่วไป', sub: 'แบบทดสอบที่ไม่ผูกกับรายวิชา ผู้ทำกรอกชื่อหรือรหัสนักศึกษาแล้วเข้าทำจากลิงก์หรือ QR' }) +
      `<div class="flex mb ex-flow"><div class="seg">${tab('create', 1, editing ? 'แก้ไขข้อสอบ' : 'สร้างข้อสอบ', sub === 'create')}<span class="ex-arrow" aria-hidden="true">›</span>${tab('sets', 2, `คลังข้อสอบ (${nBank})`, sub === 'sets' || sub === 'bank')}<span class="ex-arrow" aria-hidden="true">›</span>${tab('rooms', 3, `ผลการสอบ (${nRun})`, sub === 'rooms')}</div></div><div id="exBody"></div>`;
    const body = $('#exBody', v);
    if (sub === 'sets' || sub === 'bank') {
      body.innerHTML = `<div class="seg ex-inner mb"><a class="btn btn-sm ${sub === 'sets' ? 'btn-primary' : 'btn-ghost'}" href="#/quizzes?sub=sets" style="border:0">ชุดข้อสอบที่บันทึกไว้ (${nBank})</a><a class="btn btn-sm ${sub === 'bank' ? 'btn-primary' : 'btn-ghost'}" href="#/quizzes?sub=bank" style="border:0">คลังคำถามรายข้อ (${((D().qbank || {})._quiz || []).length})</a></div><div id="exIn"></div>`;
      const inner = $('#exIn', body); if (sub === 'bank') window.SC.bankView(inner, GB); else quizSets(inner);
    } else if (sub === 'rooms') quizRooms(body, q.e);
    else window.SC.examForm(null, null, (f) => { location.hash = qLaunched(f) ? `/quizzes?sub=rooms&e=${f.id}` : '/quizzes?sub=sets'; }, body, editing || newQuiz());
  }, { nav: '/quizzes', crumbs: () => '<b>แบบทดสอบทั่วไป</b>' });

  function openQuiz(f, after) {
    if (!qCount(f)) { toast('ชุดข้อสอบยังไม่มีคำถาม', 'err'); return; }
    f.open = true; f.status = 'open'; save(); after && after(); setTimeout(() => qrModal(f.title, `แบบทดสอบ · ${qCount(f)} ข้อ · ${qTime(f)}`, '#/f/' + f.id), 80);
  }
  function quizSets(body) {
    const draw = () => {
      const xs = quizzes().filter(f => !qLaunched(f)); const vw = window.SC.viewOf('quizsets');
      const acts = (f) => `<button class="icon-btn" data-cp="${f.id}" title="ทำสำเนา">${ic('copy')}</button><button class="icon-btn" data-edit="${f.id}" title="แก้ไข">${ic('edit')}</button><button class="icon-btn" data-del="${f.id}" title="ลบ">${ic('trash')}</button>`;
      body.innerHTML = `<div class="flex mb view-bar" style="flex-wrap:wrap;gap:10px"><p class="muted-text small">ข้อสอบที่บันทึกแล้วรอเปิดสอบ เมื่อกดเปิดห้องสอบ ข้อสอบจะย้ายไปอยู่ในแถบผลการสอบ</p><div class="spacer"></div>${window.SC.viewToggle('quizsets')}<a class="btn btn-primary" href="#/quizzes?sub=create">${ic('plus')}สร้างข้อสอบ</a></div>` +
        (!xs.length ? `<div class="card empty">${ic('award')}<p>ยังไม่มีข้อสอบที่รอเปิดสอบ</p><a class="btn btn-primary btn-sm mt-s" href="#/quizzes?sub=create">${ic('plus')}สร้างข้อสอบ</a></div>`
        : vw === 'list' ? `<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>ชุดข้อสอบ</th><th>สถานะ</th><th class="num">ข้อ</th><th class="num">คะแนน</th><th>เวลา</th><th class="num">ส่งแล้ว</th><th class="num">จัดการ</th></tr></thead><tbody>${xs.map(f => { const st = qStatus(f); return `<tr><td class="wrap"><b style="font-weight:500">${esc(f.title || 'ไม่มีชื่อ')}</b>${f.shuffle ? ' <span class="badge b-grey">สลับข้อ</span>' : ''}</td><td><span class="badge ${st[1]}">${st[0]}</span></td><td class="num mono">${qCount(f)}</td><td class="num mono">${quizScore(f, {}).max}</td><td class="small">${qTime(f)}</td><td class="num mono">${f.responses.length}</td><td class="actions-cell"><button class="btn btn-primary btn-sm" data-open="${f.id}">${ic('qr')}เปิดห้องสอบ</button>${acts(f)}</td></tr>`; }).join('')}</tbody></table></div></section>`
        : `<div class="grid g3">${xs.map(f => { const st = qStatus(f); const tot = quizScore(f, {}).max; return `<article class="card"><div class="card-pad"><div class="flex mb"><span class="badge ${st[1]}">${st[0]}</span>${f.shuffle ? '<span class="badge b-grey">สลับข้อ</span>' : ''}</div><h3>${esc(f.title || 'ไม่มีชื่อ')}</h3><p class="small muted-text mt-s">${qCount(f)} ข้อ · ${tot} คะแนน · ${qTime(f)}</p><p class="small mt-s"><b>${f.responses.length}</b> คนส่งแล้ว</p></div><div class="toolbar" style="border-top:1px solid var(--line-soft);border-bottom:0"><button class="btn btn-primary btn-sm" data-open="${f.id}">${ic('qr')}เปิดห้องสอบ</button><span class="grow"></span>${acts(f)}</div></article>`; }).join('')}</div>`);
      window.SC.bindView(body, draw);
      const get = (id) => D().forms.find(f => f.id === id);
      $$('[data-edit]', body).forEach(x => x.onclick = () => { location.hash = `/quizzes?sub=create&e=${x.dataset.edit}`; });
      $$('[data-cp]', body).forEach(x => x.onclick = () => { const c = JSON.parse(JSON.stringify(get(x.dataset.cp))); Object.assign(c, { id: uid('f'), title: c.title + ' (สำเนา)', responses: [], open: false, status: 'draft' }); D().forms.unshift(c); save(); draw(); toast('ทำสำเนาแล้ว'); });
      $$('[data-del]', body).forEach(x => x.onclick = async () => { const f = get(x.dataset.del); if (await confirmBox('ลบชุดข้อสอบ', `ลบ “${esc(f.title)}” และผลสอบ ${f.responses.length} รายการ`, 'ลบ')) { D().forms = D().forms.filter(o => o !== f); save(); draw(); } });
      $$('[data-open]', body).forEach(x => x.onclick = () => { const f = get(x.dataset.open); openQuiz(f, () => { location.hash = `/quizzes?sub=rooms&e=${f.id}`; }); });
    };
    draw();
  }
  function quizRooms(body, eid) {
    const xs = quizzes().filter(qLaunched);
    if (!xs.length) { body.innerHTML = `<div class="card empty">${ic('award')}<p>ยังไม่มีข้อสอบที่เปิดสอบ</p><p class="small muted-text">เปิดห้องสอบได้จากแถบคลังข้อสอบ แล้วผลสอบจะแสดงที่นี่</p><a class="btn btn-primary btn-sm mt-s" href="#/quizzes?sub=sets">ไปที่คลังข้อสอบ</a></div>`; return; }
    let f = xs.find(x => x.id === eid) || xs.find(x => x.responses.length) || xs[0];
    const draw = () => {
      const st = qStatus(f); const R = f.responses; const sc = R.map(r => quizScore(f, r.answers)); const tot = quizScore(f, {}).max;
      const avg = R.length ? sc.reduce((s, x) => s + x.s, 0) / R.length : 0; const flagged = R.filter(r => (r.flags || []).length).length;
      body.innerHTML = `<section class="card mb"><div class="toolbar"><select class="input" id="exSel" style="max-width:360px">${xs.map(x => `<option value="${x.id}" ${x === f ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select><span class="badge ${st[1]}">${st[0]}</span>${f.open ? `<button class="btn btn-soft btn-sm" id="rClose">ปิดห้องสอบ</button><button class="icon-btn" id="rQr" title="QR เข้าห้องสอบ">${ic('qr')}</button>` : `<button class="btn btn-ghost btn-sm" id="rOpen">${ic('qr')}เปิดห้องสอบอีกครั้ง</button>`}<span class="grow"></span><button class="btn btn-ghost btn-sm" id="rEdit">${ic('edit')}ตั้งค่าข้อสอบ</button><button class="btn btn-ghost btn-sm" id="exp">${ic('download')}ส่งออก Excel</button></div>
      <div class="toolbar small muted-text" style="gap:18px;border-bottom:0"><span>ส่งแล้ว <b style="color:var(--ink)">${R.length}</b> คน</span><span>คะแนนเฉลี่ย <b style="color:var(--ink)">${avg.toFixed(2)}/${tot}</b></span><span>คะแนนสูงสุด <b style="color:var(--ink)">${R.length ? Math.max(...sc.map(x => x.s)) : 0}/${tot}</b></span><span>มีเหตุผิดปกติ <b style="color:${flagged ? 'var(--warn)' : 'var(--navy-800)'}">${flagged}</b></span><span>${qCount(f)} ข้อ · ${qTime(f)}</span></div></section>
      <section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>ผู้ทำแบบทดสอบ</th><th>เหตุผิดปกติ</th><th>ส่งเมื่อ</th><th class="num">คะแนน</th><th class="num">จัดการ</th></tr></thead><tbody>${R.map((r, i) => `<tr><td>${esc(r.name || r.sid || 'ไม่ระบุชื่อ')}${r.sid && r.name && r.sid !== r.name ? ` <span class="small mono muted-text">${esc(r.sid)}</span>` : ''}</td><td>${(r.flags || []).length ? r.flags.map(x => `<span class="badge b-warn">${esc(x)}</span>`).join(' ') : '<span class="muted-text">–</span>'}</td><td class="small mono">${fmtDT(r.at)}</td><td class="num mono"><b>${sc[i].s}</b>/${tot}</td><td class="actions-cell"><button class="btn btn-ghost btn-sm" data-v="${i}">ดูคำตอบ</button><button class="btn btn-ghost btn-sm" data-r="${i}">ให้สอบใหม่</button></td></tr>`).join('') || '<tr><td colspan="5" class="empty">ยังไม่มีผู้ส่งคำตอบ</td></tr>'}</tbody></table></div></section>`;
      $('#exSel', body).onchange = (e) => { f = xs.find(x => x.id === e.target.value); draw(); };
      if ($('#rClose', body)) $('#rClose', body).onclick = () => { f.open = false; f.status = 'closed'; save(); draw(); toast('ปิดห้องสอบแล้ว'); };
      if ($('#rQr', body)) $('#rQr', body).onclick = () => qrModal(f.title, `แบบทดสอบ · ${qCount(f)} ข้อ · ${qTime(f)}`, '#/f/' + f.id);
      if ($('#rOpen', body)) $('#rOpen', body).onclick = () => openQuiz(f, draw);
      $('#rEdit', body).onclick = () => { location.hash = `/quizzes?sub=create&e=${f.id}`; };
      const qs = f.questions.filter(x => x.type !== 'section');
      $('#exp', body).onclick = () => exportRows('quiz-' + f.title, [['ผู้ทำแบบทดสอบ', 'รหัส/ชื่อที่กรอก', 'เริ่ม', 'ส่ง', 'คะแนน', 'คะแนนเต็ม', 'เหตุผิดปกติ', ...qs.map(x => x.q)], ...R.map((r, i) => [r.name || '', r.sid || '', r.start ? fmtDT(r.start) : '', fmtDT(r.at), sc[i].s, tot, (r.flags || []).join('; '), ...qs.map(x => [].concat(r.answers[x.id] ?? '').join(', '))])], 'xls');
      $$('[data-v]', body).forEach(x => x.onclick = () => { const r = R[+x.dataset.v]; const ga = (qq, a) => quizScore({ questions: [qq] }, { [qq.id]: a }).s;
        modal({ title: 'คำตอบของ ' + (r.name || r.sid || 'ผู้ทำแบบทดสอบ'), wide: true, body: `<p class="small muted-text mb">${r.start ? 'เริ่ม ' + fmtDT(r.start) + ' · ' : ''}ส่ง ${fmtDT(r.at)} · คะแนน ${sc[+x.dataset.v].s}/${tot}${(r.flags || []).length ? ' · ' + r.flags.map(esc).join(', ') : ''}</p>${qs.map((qq, i) => { const a = r.answers[qq.id]; const pt = ga(qq, a);
          return `<div class="card card-pad mb" style="border-left:4px solid ${pt ? 'var(--ok)' : 'var(--bad)'}"><div class="flex" style="justify-content:space-between"><b>ข้อ ${i + 1}. ${esc(qq.q)}</b><span class="badge ${pt ? 'b-ok' : 'b-bad'}">${pt}/${qq.points || 0}</span></div><p class="small mt-s">ตอบ: <b>${esc([].concat(a ?? '– ไม่ได้ตอบ –').join(', '))}</b></p><p class="small muted-text">เฉลย: ${esc([].concat(qq.answer ?? '').join(', '))}</p></div>`; }).join('')}`, foot: '<button class="btn btn-primary" data-close>ปิด</button>' }); });
      $$('[data-r]', body).forEach(x => x.onclick = async () => { const r = R[+x.dataset.r]; if (await confirmBox('ให้สอบใหม่', `ลบผลสอบของ ${esc(r.name || r.sid || 'ผู้ทำแบบทดสอบ')} เพื่อให้เข้าสอบใหม่ได้`, 'ลบผลสอบ')) { f.responses.splice(+x.dataset.r, 1); save(); draw(); } });
    };
    draw();
  }

  route('/forms', (v) => {
    const draw = () => { const sv = D().forms.filter(f => !f.quiz); const vw = window.SC.viewOf('forms');
      const stB = (f) => f.open ? '<span class="badge b-ok">เปิดรับ</span>' : '<span class="badge b-grey">ปิดรับ</span>';
      const nq = (f) => f.questions.filter(q => q.type !== 'section').length;
      const acts = (f) => `<button class="icon-btn" data-qr="${f.id}" title="แชร์">${ic('qr')}</button><button class="icon-btn" data-cp="${f.id}" title="คัดลอก">${ic('copy')}</button><button class="icon-btn" data-d="${f.id}" title="ลบ">${ic('trash')}</button>`;
      const empty = `<div class="card empty" style="grid-column:1/-1">${ic('form')}<p>ยังไม่มีแบบสำรวจ</p></div>`;
      v.innerHTML = back('', 'แบบฟอร์มสำรวจ', 'สร้างแบบสำรวจความคิดเห็น แบบประเมิน หรือแบบเก็บข้อมูล แล้วแชร์ลิงก์หรือ QR', `<button class="btn btn-primary" id="ns">${ic('plus')}สร้างแบบสำรวจ</button>`) + window.SC.viewBar('forms', `<span class="small muted-text">ทั้งหมด <b style="color:var(--ink)">${sv.length}</b> แบบสำรวจ</span>`) +
        (!sv.length ? empty : vw === 'list' ? `<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>แบบสำรวจ</th><th>สถานะ</th><th class="num">คำถาม</th><th class="num">คำตอบ</th><th class="num">จัดการ</th></tr></thead><tbody>${sv.map(f => `<tr><td class="wrap"><a href="#/forms/${f.id}"><b style="font-weight:500">${esc(f.title)}</b></a></td><td>${stB(f)}</td><td class="num mono">${nq(f)}</td><td class="num mono">${f.responses.length}</td><td class="actions-cell"><a class="btn btn-soft btn-sm" href="#/forms/${f.id}">${ic('edit')}แก้ไข</a><a class="btn btn-ghost btn-sm" href="#/forms/${f.id}/results">${ic('chart')}คำตอบ</a>${acts(f)}</td></tr>`).join('')}</tbody></table></div></section>`
        : `<div class="grid g3">${sv.map(f => `<article class="card"><div class="card-pad"><div class="flex mb"><span class="badge b-grey">แบบสำรวจ</span>${stB(f)}</div><h3>${esc(f.title)}</h3><p class="small muted-text mt-s">${nq(f)} คำถาม · ${f.responses.length} คำตอบ</p></div><div class="toolbar form-actions" style="border-top:1px solid var(--line-soft);border-bottom:0"><a class="btn btn-soft btn-sm" href="#/forms/${f.id}">${ic('edit')}แก้ไข</a><a class="btn btn-ghost btn-sm" href="#/forms/${f.id}/results">${ic('chart')}คำตอบ</a><span class="grow"></span>${acts(f)}</div></article>`).join('')}</div>`);
      window.SC.bindView(v, draw);
      const mk = (quiz) => { const f = { id: uid('f'), title: quiz ? 'แบบทดสอบใหม่' : 'แบบสำรวจใหม่', quiz, open: false, questions: quiz ? [] : [{ id: uid('q'), type: 'single', q: 'คำถามที่ 1', options: ['ตัวเลือก 1', 'ตัวเลือก 2'], required: true }], ...(quiz ? { status: 'draft', timing: 'none', minutes: 30, reveal: 'score', eqPoints: true } : {}), responses: [] }; D().forms.unshift(f); save(); go('/forms/' + f.id); };
      $('#ns').onclick = () => mk(false);
      $$('[data-qr]').forEach(b => b.onclick = () => { const f = D().forms.find(x => x.id === b.dataset.qr); qrModal(f.title, f.quiz ? 'แบบทดสอบ' : 'แบบสำรวจ', '#/f/' + f.id); });
      $$('[data-cp]').forEach(b => b.onclick = () => { const f = D().forms.find(x => x.id === b.dataset.cp); const c = JSON.parse(JSON.stringify(f)); c.id = uid('f'); c.title += ' (สำเนา)'; c.responses = []; c.open = false; D().forms.unshift(c); save(); draw(); toast('คัดลอกฟอร์มแล้ว'); });
      $$('[data-d]').forEach(b => b.onclick = async () => { const f = D().forms.find(x => x.id === b.dataset.d); if (await confirmBox('ลบฟอร์ม', `ลบ “${esc(f.title)}” และคำตอบ ${f.responses.length} รายการ`, 'ลบ')) { D().forms = D().forms.filter(x => x !== f); save(); draw(); } }); };
    draw();
  }, { nav: '/forms', crumbs: () => '<b>แบบฟอร์มสำรวจ</b>' });

  route('/forms/:id', (v, { id }) => {
    const f = D().forms.find(x => x.id === id); if (!f) { v.innerHTML = '<div class="card empty">ไม่พบฟอร์ม</div>'; return; }
    if (f.quiz) { location.replace(`#/quizzes?sub=${f.open || f.responses.length ? 'rooms' : 'create'}&e=${f.id}`); return; }
    const draw = () => {
      v.innerHTML = back('/forms', f.quiz ? 'แก้ไขแบบทดสอบ' : 'แก้ไขแบบสำรวจ', '', `<label class="flex small"><input type="checkbox" id="open" ${f.open ? 'checked' : ''}> เปิดรับคำตอบ</label><button class="btn btn-ghost" id="paste">${ic('upload')}วางข้อสอบ</button><a class="btn btn-ghost" href="#/f/${f.id}" target="_blank">${ic('eye')}ดูตัวอย่าง</a><button class="btn btn-primary" id="share">${ic('qr')}แชร์</button>`) +
        `<section class="card card-pad mb" style="border-top:4px solid var(--blue-600)"><input class="input" id="title" value="${esc(f.title)}" style="font-size:20px;font-weight:600;border-color:transparent;padding-left:0"></section><div id="qs">${f.questions.map((q, i) => `<section class="card card-pad mb" data-q="${i}"><div class="row mb"><input class="input grow" data-f="q" value="${esc(q.q)}" placeholder="คำถาม"><select class="input" data-f="type" style="width:auto">${Object.entries(QT).map(([k, t]) => `<option value="${k}" ${q.type === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>${hasOpts(q.type) ? `<div class="field"><label>ตัวเลือก (บรรทัดละหนึ่งตัวเลือก)</label><textarea class="input" data-f="options" style="min-height:80px">${esc((q.options || []).join('\n'))}</textarea></div>` : ''}${f.quiz && q.type !== 'section' ? `<div class="row-2"><div class="field"><label>เฉลย${q.type === 'multi' ? ' (คั่นด้วย ,)' : ''}</label>${hasOpts(q.type) && q.type !== 'multi' ? `<select class="input" data-f="answer">${(q.options || []).map(o => `<option ${q.answer === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : `<input class="input" data-f="answer" value="${esc(Array.isArray(q.answer) ? q.answer.join(',') : q.answer ?? '')}">`}</div><div class="field"><label>คะแนน</label><input class="input" type="number" min="0" data-f="points" value="${q.points ?? 1}"></div></div>` : ''}<div class="row small"><label class="flex"><input type="checkbox" data-f="required" ${q.required ? 'checked' : ''}> จำเป็นต้องตอบ</label><span class="grow"></span><button class="icon-btn" data-up="${i}" title="เลื่อนขึ้น">▲</button><button class="icon-btn" data-dup="${i}" title="ทำสำเนา">${ic('copy')}</button><button class="icon-btn" data-del="${i}" title="ลบ">${ic('trash')}</button></div></section>`).join('')}</div><button class="btn btn-soft" id="addQ">${ic('plus')}เพิ่มคำถาม</button>`;
      $('#title').onchange = (e) => { f.title = e.target.value; save(); };
      $('#open').onchange = (e) => { f.open = e.target.checked; save(); toast(f.open ? 'เปิดรับคำตอบแล้ว' : 'ปิดรับคำตอบแล้ว'); };
      $('#share').onclick = () => qrModal(f.title, f.quiz ? 'แบบทดสอบ' : 'แบบสำรวจ', '#/f/' + f.id);
      $$('[data-q]').forEach(sec => { const q = f.questions[+sec.dataset.q]; $$('[data-f]', sec).forEach(inp => inp.onchange = () => { const k = inp.dataset.f; let val = inp.type === 'checkbox' ? inp.checked : inp.value;
        if (k === 'options') val = val.split('\n').map(s => s.trim()).filter(Boolean); if (k === 'points') val = +val; if (k === 'answer' && q.type === 'multi') val = val.split(',').map(s => s.trim()).filter(Boolean);
        q[k] = val; if (k === 'type' && hasOpts(val) && !q.options) q.options = ['ตัวเลือก 1', 'ตัวเลือก 2']; save(); if (k === 'type' || k === 'options') draw(); }); });
      $$('[data-up]').forEach(b => b.onclick = () => { const i = +b.dataset.up; if (i > 0) { [f.questions[i - 1], f.questions[i]] = [f.questions[i], f.questions[i - 1]]; save(); draw(); } });
      $$('[data-dup]').forEach(b => b.onclick = () => { const i = +b.dataset.dup; f.questions.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(f.questions[i])), id: uid('q') }); save(); draw(); });
      $$('[data-del]').forEach(b => b.onclick = () => { f.questions.splice(+b.dataset.del, 1); save(); draw(); });
      $('#addQ').onclick = () => { f.questions.push({ id: uid('q'), type: 'short', q: 'คำถามใหม่', required: false, ...(f.quiz ? { answer: '', points: 1 } : {}) }); save(); draw(); };
      $('#paste').onclick = () => modal({ title: 'วางข้อสอบ', wide: true, body: `<p class="small muted-text mb">รูปแบบ: บรรทัดคำถาม ตามด้วยตัวเลือกขึ้นต้นด้วย - และใส่ * หน้าคำตอบที่ถูก เว้นบรรทัดว่างระหว่างข้อ</p><textarea class="input" id="t" style="min-height:180px">ข้อใดคือหน้าที่ทางการจัดการ\n*- การวางแผน\n- การผลิต\n- การขาย</textarea><div id="pv" class="mt"></div>`, foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-ghost" id="chk">ตรวจตัวอย่าง</button><button class="btn btn-primary" id="ok" disabled>เพิ่มคำถาม</button>`,
        onMount: (el, close) => { let parsed = []; $('#chk', el).onclick = () => { parsed = $('#t', el).value.trim().split(/\n\s*\n/).map(b => { const L = b.split('\n').map(s => s.trim()).filter(Boolean); const opts = L.slice(1).map(l => ({ ok: l.startsWith('*'), t: l.replace(/^\*?\s*-\s*/, '') })); return { q: L[0], options: opts.map(o => o.t), answer: opts.find(o => o.ok)?.t, err: !opts.length ? 'ไม่มีตัวเลือก' : !opts.some(o => o.ok) ? 'ไม่มีเฉลย' : '' }; });
          $('#pv', el).innerHTML = `<table class="tbl"><thead><tr><th>คำถาม</th><th>ตัวเลือก</th><th>เฉลย</th><th>ผล</th></tr></thead><tbody>${parsed.map(p => `<tr><td>${esc(p.q)}</td><td class="small">${p.options.map(esc).join(' / ')}</td><td>${esc(p.answer || '–')}</td><td>${p.err ? `<span class="badge b-bad">${p.err}</span>` : '<span class="badge b-ok">พร้อม</span>'}</td></tr>`).join('')}</tbody></table>`; $('#ok', el).disabled = !parsed.some(p => !p.err); };
          $('#ok', el).onclick = () => { const ok = parsed.filter(p => !p.err); ok.forEach(p => f.questions.push({ id: uid('q'), type: 'single', q: p.q, options: p.options, answer: p.answer, points: 1, required: true })); save(); close(); draw(); toast(`เพิ่ม ${ok.length} ข้อ`); }; } });
    };
    draw();
  }, { nav: '/forms', crumbs: () => '<a href="#/forms">แบบฟอร์มสำรวจ</a> / <b>แก้ไข</b>' });

  route('/forms/:id/results', (v, { id }) => {
    const f = D().forms.find(x => x.id === id); if (!f) { v.innerHTML = '<div class="card empty">ไม่พบฟอร์ม</div>'; return; }
    if (f.quiz) { location.replace(`#/quizzes?sub=rooms&e=${f.id}`); return; }
    const qs = f.questions.filter(q => q.type !== 'section'); const R = f.responses;
    const summary = (q) => { const vals = R.map(r => (r.answers || {})[q.id]).filter(x => x != null && x !== '');
      if (hasOpts(q.type) || q.type === 'rating' || q.type === 'tf') { const opts = q.type === 'rating' ? ['1', '2', '3', '4', '5'] : q.options; const cnt = opts.map(o => vals.flat().filter(x => String(x) === o).length); const tot = Math.max(1, vals.length);
        return opts.map((o, i) => `<div class="poll-row"><div class="top"><span>${esc(o)}${f.quiz && (q.answer === o || (Array.isArray(q.answer) && q.answer.includes(o))) ? ' ✓' : ''}</span><b class="mono">${cnt[i]}</b></div><div class="progress"><i style="width:${cnt[i] / tot * 100}%"></i></div></div>`).join('') + (q.type === 'rating' && vals.length ? `<p class="small muted-text">ค่าเฉลี่ย ${(vals.reduce((s, x) => s + +x, 0) / vals.length).toFixed(2)}</p>` : ''); }
      return `<ul class="list">${vals.slice(0, 8).map(x => `<li class="small">${esc(x)}</li>`).join('') || '<li class="small muted-text">ไม่มีคำตอบ</li>'}</ul>`; };
    v.innerHTML = back('/forms', esc(f.title), `${R.length} คำตอบ · ผลลัพธ์เห็นเฉพาะผู้สร้างฟอร์ม`, `<button class="btn btn-ghost" data-k="csv">${ic('download')}CSV</button><button class="btn btn-primary" data-k="xls">${ic('download')}Excel</button>`) +
      (f.quiz && R.length ? `<div class="grid g3 mb">${(() => { const sc = R.map(r => quizScore(f, r.answers)); const mx = sc[0].max; const avg = sc.reduce((s, x) => s + x.s, 0) / sc.length; return [['ผู้ทำแบบทดสอบ', R.length], ['คะแนนเฉลี่ย', avg.toFixed(2) + ' / ' + mx], ['คะแนนสูงสุด', Math.max(...sc.map(x => x.s)) + ' / ' + mx]].map(([l, x]) => `<div class="card stat"><div class="label">${l}</div><div class="value">${x}</div></div>`).join(''); })()}</div>` : '') +
      (f.quiz && R.length ? `<section class="card mb"><div class="table-wrap"><table class="tbl"><thead><tr><th>ผู้ทำแบบทดสอบ</th><th>ส่งเมื่อ</th><th>เหตุผิดปกติ</th><th class="num">คะแนน</th></tr></thead><tbody>${R.map(r => { const sc = quizScore(f, r.answers); return `<tr><td>${esc(r.name || r.sid || 'ไม่ระบุชื่อ')}</td><td class="small mono">${fmtDT(r.at)}</td><td>${(r.flags || []).length ? r.flags.map(x => `<span class="badge b-warn">${esc(x)}</span>`).join(' ') : '<span class="muted-text">–</span>'}</td><td class="num mono"><b>${sc.s}</b>/${sc.max}</td></tr>`; }).join('')}</tbody></table></div></section>` : '') +
      `<div class="grid g2">${qs.map(q => `<section class="card card-pad"><div class="small muted-text">${QT[q.type] || (window.SC.QTYPE || {})[q.type] || ''}</div><h3 class="mb">${esc(q.q)}</h3>${summary(q)}</section>`).join('')}</div>`;
    $$('[data-k]').forEach(b => b.onclick = () => exportRows('form-' + f.title, [['เวลา', ...(f.quiz ? ['ผู้ทำแบบทดสอบ', 'เหตุผิดปกติ'] : []), ...qs.map(q => q.q), ...(f.quiz ? ['คะแนน'] : [])], ...R.map(r => [fmtDT(r.at), ...(f.quiz ? [r.name || r.sid || '', (r.flags || []).join('; ')] : []), ...qs.map(q => [].concat(r.answers[q.id] ?? '').join(', ')), ...(f.quiz ? [quizScore(f, r.answers).s] : [])])], b.dataset.k));
  }, { nav: '/forms', crumbs: () => '<a href="#/forms">แบบฟอร์มสำรวจ</a> / <b>คำตอบ</b>' });

  // ฟอร์มสาธารณะ
  route('/f/:id', (root, { id }) => {
    const f = D().forms.find(x => x.id === id);
    const shell = (body) => `<div class="public"><div class="brand"><div class="brand-mark">SPU</div><div><div class="brand-name">SmartClass</div><div class="brand-sub">Sripatum University</div></div></div><div class="public-card" style="width:min(680px,100%)"><div class="head"><h2>${esc(f?.title || 'ไม่พบฟอร์ม')}</h2><p>${f ? (f.quiz ? 'แบบทดสอบ' : 'แบบสำรวจ') + ' · * จำเป็นต้องตอบ' : ''}</p></div><div class="body">${body}</div></div></div>`;
    if (!f) { root.innerHTML = shell('<div class="empty">ลิงก์นี้ไม่ถูกต้อง</div>'); return; }
    if (f.quiz) return quizRoom(root, f);
    if (!f.open) { root.innerHTML = shell(`<div class="empty">${ic('lock')}<h3>ฟอร์มนี้ปิดรับคำตอบแล้ว</h3></div>`); return; }
    const field = (q) => { const n = `name="${q.id}"`; const req = q.required ? ' <span style="color:var(--bad)">*</span>' : '';
      if (q.type === 'section') return `<h3 class="mt mb" style="border-bottom:1px solid var(--line);padding-bottom:8px">${esc(q.q)}</h3>`;
      let inp = { short: `<input class="input" ${n}>`, long: `<textarea class="input" ${n}></textarea>`, email: `<input class="input" type="email" ${n}>`, number: `<input class="input" type="number" ${n}>`, date: `<input class="input" type="date" ${n}>`, time: `<input class="input" type="time" ${n}>`,
        single: (q.options || []).map(o => `<label class="flex" style="padding:4px 0"><input type="radio" ${n} value="${esc(o)}">${esc(o)}</label>`).join(''), multi: (q.options || []).map(o => `<label class="flex" style="padding:4px 0"><input type="checkbox" ${n} value="${esc(o)}">${esc(o)}</label>`).join(''),
        dropdown: `<select class="input" ${n}><option value="">— เลือก —</option>${(q.options || []).map(o => `<option>${esc(o)}</option>`).join('')}</select>`, rating: `<div class="row">${[1, 2, 3, 4, 5].map(k => `<label class="btn btn-ghost btn-sm"><input type="radio" ${n} value="${k}"> ${k}</label>`).join('')}<span class="small muted-text">1 = น้อยที่สุด · 5 = มากที่สุด</span></div>` }[q.type] || '';
      return `<div class="field" data-qid="${q.id}"><label>${esc(q.q)}${req}</label>${inp}<div class="error-text"></div></div>`; };
    root.innerHTML = shell(`<form id="pf" novalidate>${f.questions.map(field).join('')}<button class="btn btn-primary btn-lg" style="width:100%">ส่งคำตอบ</button></form>`);
    $('#pf').onsubmit = (e) => { e.preventDefault(); const fd = new FormData(e.target); const ans = {}; let bad = false;
      for (const q of f.questions) { if (q.type === 'section') continue; const val = q.type === 'multi' ? fd.getAll(q.id) : fd.get(q.id); const empty = val == null || val === '' || (Array.isArray(val) && !val.length); const box = $(`[data-qid="${q.id}"] .error-text`);
        box.textContent = ''; if (q.required && empty) { box.textContent = 'กรุณาตอบคำถามนี้'; bad = true; } else if (q.type === 'email' && !empty && !/^\S+@\S+\.\S+$/.test(val)) { box.textContent = 'รูปแบบอีเมลไม่ถูกต้อง'; bad = true; } ans[q.id] = q.type === 'rating' && !empty ? +val : val; }
      if (bad) { $('.error-text:not(:empty)')?.closest('.field')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      f.responses.push({ at: new Date().toISOString(), answers: ans }); save();
      const sc = f.quiz && !D().pub ? quizScore(f, ans) : null;
      $('.public-card .body').innerHTML = `<div class="success"><div class="ring">${ic('check')}</div><h3>ส่งคำตอบเรียบร้อย</h3>${sc ? `<p class="mt-s">คะแนนของคุณ</p><div class="timer-face" style="font-size:52px;padding:6px 0">${sc.s} / ${sc.max}</div>` : (f.quiz && D().pub ? '<p class="muted-text mt-s">อาจารย์จะตรวจและแจ้งคะแนนภายหลัง</p>' : '<p class="muted-text mt-s">ขอบคุณสำหรับคำตอบ</p>')}</div>`; };
  }, { public: true });

  /* ---------- Portfolio ---------- */
  const PF_BANDS = ['linear-gradient(135deg,#2563C9,#12305A)', 'linear-gradient(135deg,#0E7C86,#0B3D4A)', 'linear-gradient(135deg,#5B4BC4,#241B5C)', 'linear-gradient(135deg,#B4532A,#5A2412)', 'linear-gradient(135deg,#2F7D4F,#123826)', 'linear-gradient(135deg,#8A3B7A,#3A1534)'];
  const PERSONAL = '_personal';
  const pfView = () => localStorage.getItem('spu-sc-pfview') === 'list' ? 'list' : 'grid';
  const pfToggle = () => window.SC.viewToggle('portfolio');
  const bindPf = (v, redraw) => {
    $$('[data-view]', v).forEach(b => b.onclick = () => { localStorage.setItem('spu-sc-pfview', b.dataset.view); redraw(); });
    $$('[data-href]', v).forEach(el => { el.onclick = (e) => { if (e.target.closest('button,a,input,select')) return; location.hash = el.dataset.href; }; el.onkeydown = (e) => { if (e.key === 'Enter' && e.target === el) location.hash = el.dataset.href; }; });
    $$('[data-pub]').forEach(b => b.onclick = () => { const p = D().portfolio.find(x => x.id === b.dataset.pub); p.public = !p.public; save(); redraw(); toast(p.public ? 'เผยแพร่ในคลังแล้ว' : 'ย้ายเป็นส่วนตัว'); });
    $$('[data-del]').forEach(b => b.onclick = async () => { if (await confirmBox('ลบผลงาน', 'ต้องการลบผลงานนี้หรือไม่', 'ลบ')) { const p = D().portfolio.find(x => x.id === b.dataset.del); D().portfolio = D().portfolio.filter(x => x.id !== b.dataset.del); save(); toast('ลบผลงานแล้ว'); if (b.dataset.after) location.hash = b.dataset.after; else redraw(); } });
  };
  const pfKey = (p) => p.course || PERSONAL;
  const pfDefs = () => (D().pfGroups = D().pfGroups || []);
  const pfGroups = () => {
    const seen = new Map(); const courses = D().courses;
    const fromCourse = (code, extra = {}) => { const i = courses.findIndex(c => c.code === code); const c = courses[i]; return { key: code, code, name: c ? c.name : 'รายวิชาอื่น', cid: c?.id, sec: c?.section, term: c?.term, linked: !!c, band: PF_BANDS[(c?.color ?? (i < 0 ? seen.size : i)) % PF_BANDS.length], ...extra }; };
    pfDefs().forEach((d, i) => seen.set(d.key, d.custom ? { ...d, band: PF_BANDS[(i + 3) % PF_BANDS.length], explicit: true } : fromCourse(d.key, { explicit: true })));
    D().portfolio.forEach(p => { const k = pfKey(p); if (k !== PERSONAL && !seen.has(k)) seen.set(k, fromCourse(k)); });
    const list = [...seen.values(), { key: PERSONAL, code: 'ผลงานส่วนตัว', name: 'ผลงานที่ไม่ได้มาจากรายวิชา', band: 'linear-gradient(135deg,#5E6B7E,#2A3342)', personal: true }];
    return list.map(g => { const items = D().portfolio.filter(p => pfKey(p) === g.key); return { ...g, items, pub: items.filter(p => p.public).length, wait: items.filter(p => p.consent !== 'ครบ').length, skills: [...new Set(items.flatMap(p => p.skills))] }; });
  };
  /* คะแนนผลงาน: ผลงานที่ล้อจากรายวิชาอ่าน/เขียนสมุดคะแนนของงานนั้นโดยตรง จึงตรงกันสองทาง */
  const pfScore = (w) => {
    if (w.src) { const [aid, who] = w.src.split('|'); const a = D().assignments.find(x => x.id === aid);
      if (a) { const g = (D().groups[a.courseId] || []).find(x => x.id === who); const members = g ? g.members : [who]; const sc = D().scores[aid] || {}; const vals = members.map(m => sc[m] ?? null);
        const same = vals.every(v => v === vals[0]); return { linked: true, a, c: course(a.courseId), g, members, value: same ? vals[0] : null, mixed: !same, max: +a.max }; } }
    return { linked: false, value: w.score ?? null, max: +(w.max || 100) };
  };
  const pfSetScore = (w, n, max) => { const i = pfScore(w);
    if (i.linked) { const sc = D().scores[i.a.id] = D().scores[i.a.id] || {}; i.members.forEach(m => { const old = sc[m] ?? null; if (old === n) return; sc[m] = n; window.SC.logScore?.(i.c.id, i.a.id, m, old, n, 'แฟ้มสะสมผลงาน', w.title); }); }
    else { w.score = n; if (max) w.max = max; }
    save(); };
  const scoreTxt = (w) => { const i = pfScore(w); return i.mixed ? '<span class="faint">ต่างกัน</span>' : i.value == null ? '<span class="faint">–</span>' : `<b>${i.value}</b><span class="faint">/${i.max}</span>`; };
  const pfLabel = (p) => { if (!p.course) return ''; const d = pfDefs().find(x => x.key === p.course); return d && d.custom ? d.code : p.course; };
  /* นำงานที่นักศึกษาส่งในรายวิชาเข้ามาเป็นผลงาน (งานกลุ่ม = 1 ผลงานต่อกลุ่ม) */
  const importFromCourse = (cid, aids) => {
    const c = course(cid); let n = 0; const have = new Set(D().portfolio.map(p => p.src).filter(Boolean));
    aids.forEach(aid => { const a = D().assignments.find(x => x.id === aid); const sub = D().subs[aid] || {}; if (!a) return;
      const desc = `ผลงานจากงาน "${a.title}" รายวิชา ${c.code} ${c.name}`;
      if (a.type === 'group') { (D().groups[cid] || []).forEach(g => { const who = g.members.filter(m => sub[m]); if (!who.length) return; const src = aid + '|' + g.id; if (have.has(src)) return; const o = window.SC.student(who[0]); if (!o) return; const cb = g.members.filter(m => m !== o.id).map(m => window.SC.student(m)?.name).filter(Boolean);
        D().portfolio.push({ id: uid('p'), title: `${a.title} · ${g.name}`, owner: o.id, ownerName: o.name, collab: cb, skills: [], desc, course: c.code, public: false, consent: cb.length ? `รอผู้ร่วมงาน ${cb.length} คน` : 'ครบ', link: sub[who[0]].link || '', src, at: new Date().toISOString() }); have.add(src); n++; }); }
      else Object.entries(sub).forEach(([sid, sb]) => { const src = aid + '|' + sid; if (have.has(src)) return; const o = window.SC.student(sid); if (!o) return;
        D().portfolio.push({ id: uid('p'), title: a.title, owner: o.id, ownerName: o.name, collab: [], skills: [], desc, course: c.code, public: false, consent: 'ครบ', link: sb.link || '', src, at: new Date().toISOString() }); have.add(src); n++; });
    });
    return n;
  };
  const groupModal = (preCid) => modal({ title: 'เพิ่มรายวิชาในแฟ้มผลงาน', wide: true,
    body: `<div class="pf-pick" role="radiogroup"><label class="pf-opt"><input type="radio" name="gm" value="course" ${preCid !== '' ? 'checked' : ''}><span>${ic('book')}<b>ล้อจากรายวิชาที่สอน</b><small>ใช้รหัสและชื่อจากรายวิชาเดิม และเลือกนำงานที่นักศึกษาส่งมาเป็นผลงานได้</small></span></label><label class="pf-opt"><input type="radio" name="gm" value="new" ${preCid === '' ? 'checked' : ''}><span>${ic('plus')}<b>สร้างใหม่</b><small>ตั้งชื่อเอง เช่น โครงการพิเศษ ค่าย หรือการแข่งขัน</small></span></label></div>
      <div id="gmCourse"><div class="field"><label>รายวิชาที่สอน</label><select class="input" id="gc">${D().courses.map(c => `<option value="${c.id}" ${c.id === preCid ? 'selected' : ''}>${esc(c.code)} ${esc(c.name)} · กลุ่ม ${esc(c.section)}</option>`).join('')}</select></div><div class="field"><label>นำงานที่นักศึกษาส่งมาเป็นผลงาน (ไม่บังคับ)</label><div id="gaList" class="pf-alist"></div><div class="help">งานกลุ่มจะได้ 1 ผลงานต่อกลุ่ม และต้องรอผู้ร่วมงานอนุญาตก่อนเผยแพร่ ผลงานที่นำเข้าทั้งหมดเริ่มเป็น "ส่วนตัว"</div></div></div>
      <div id="gmNew" class="hide"><div class="row-2"><div class="field"><label>รหัส/ชื่อย่อ</label><input class="input" id="gk" maxlength="16" placeholder="เช่น CAMP68"></div><div class="field"><label>ชื่อรายวิชาหรือหมวดผลงาน</label><input class="input" id="gn" placeholder="เช่น ค่ายผู้ประกอบการรุ่นเยาว์"></div></div></div><div class="error-text" id="err"></div>`,
    foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">${ic('check')}สร้าง</button>`,
    onMount: (el, close) => {
      const mode = () => $('input[name="gm"]:checked', el).value;
      const list = () => { const cid = $('#gc', el).value; const as = D().assignments.filter(a => a.courseId === cid && a.submitMode !== 'none'); $('#gaList', el).innerHTML = as.length ? as.map(a => { const n = Object.keys(D().subs[a.id] || {}).length; return `<label class="pf-aitem"><input type="checkbox" value="${a.id}" ${n ? '' : 'disabled'}><span>${esc(a.title)}</span><span class="badge ${a.type === 'group' ? 'b-blue' : 'b-grey'}">${a.type === 'group' ? 'กลุ่ม' : 'เดี่ยว'}</span><span class="small faint">ส่งแล้ว ${n} คน</span></label>`; }).join('') : '<div class="small faint">รายวิชานี้ยังไม่มีงานที่ให้ส่งไฟล์หรือลิงก์</div>'; };
      const sync = () => { $('#gmCourse', el).classList.toggle('hide', mode() !== 'course'); $('#gmNew', el).classList.toggle('hide', mode() !== 'new'); $('#ok', el).lastChild.textContent = mode() === 'course' ? 'เพิ่มรายวิชา' : 'สร้าง'; };
      $$('input[name="gm"]', el).forEach(r => r.onchange = sync); $('#gc', el).onchange = list; list(); sync();
      $('#ok', el).onclick = () => { const err = (m) => { $('#err', el).textContent = m; };
        if (mode() === 'course') { const c = course($('#gc', el).value); if (!pfDefs().some(d => d.key === c.code)) pfDefs().push({ key: c.code, cid: c.id });
          const aids = $$('#gaList input:checked', el).map(x => x.value); const n = aids.length ? importFromCourse(c.id, aids) : 0; save(); close(); toast(n ? `เพิ่ม ${c.code} และนำเข้าผลงาน ${n} ชิ้น` : `เพิ่ม ${c.code} ในแฟ้มผลงานแล้ว`); location.hash = '/portfolio/c/' + encodeURIComponent(c.code); }
        else { const code = $('#gk', el).value.trim(), name = $('#gn', el).value.trim(); if (!code) return err('กรุณากรอกรหัสหรือชื่อย่อ'); if (!name) return err('กรุณากรอกชื่อ');
          if (pfGroups().some(g => g.code.toLowerCase() === code.toLowerCase())) return err('มีรหัสนี้อยู่แล้ว');
          const key = 'x-' + uid('g'); pfDefs().push({ key, code, name, custom: true }); save(); close(); toast('สร้างหมวดผลงานแล้ว'); location.hash = '/portfolio/c/' + encodeURIComponent(key); } };
    } });
  const pfGroup = (key) => pfGroups().find(g => g.key === key);
  const pubBadge = (p) => p.public ? '<span class="badge b-ok">เผยแพร่</span>' : '<span class="badge b-warn">ส่วนตัว</span>';
  const consentTxt = (p) => p.consent === 'ครบ' ? '<span class="ok-text">ครบ</span>' : `<span class="warn-text">${esc(p.consent)}</span>`;
  const pubBtn = (p) => `<button class="btn btn-ghost btn-sm" data-pub="${p.id}" ${!p.public && p.consent !== 'ครบ' ? 'disabled title="รอการอนุญาตจากผู้ร่วมงาน"' : ''}>${p.public ? 'ยกเลิกเผยแพร่' : 'เผยแพร่'}</button>`;
  const workCard = (p, manage) => `<article class="card work-card ${manage ? 'clickable' : ''}" ${manage ? `tabindex="0" data-href="#/portfolio/w/${p.id}"` : ''}><div class="work-thumb">${ic('award')}</div><div class="work-body"><div class="flex">${p.course ? `<span class="badge b-blue">${esc(pfLabel(p))}</span>` : '<span class="badge b-grey">ผลงานส่วนตัว</span>'}${manage ? pubBadge(p) : ''}</div><h3>${manage ? `<a href="#/portfolio/w/${p.id}">${esc(p.title)}</a>` : esc(p.title)}</h3><p class="small muted-text">${esc(p.desc)}</p><div class="small"><b>${esc(p.ownerName)}</b>${p.collab.length ? ` · ร่วมกับ ${p.collab.map(esc).join(', ')}` : ''}</div><div class="chips">${p.skills.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>${manage ? `<div class="small muted-text pf-cardmeta"><span>การอนุญาต: ${esc(p.consent)}</span><span class="pf-sc">${pfScore(p).linked ? ic('link') : ''}คะแนน ${scoreTxt(p)}</span></div><div class="row mt-s">${pubBtn(p)}<button class="icon-btn" data-del="${p.id}" aria-label="ลบผลงาน">${ic('trash')}</button></div>` : ''}</div></article>`;
  const addWork = (preCourse, after) => modal({ title: 'เพิ่มผลงาน', wide: true, body: `<div class="field"><label>ชื่อผลงาน</label><input class="input" id="t"></div><div class="row-2"><div class="field"><label>รหัสเจ้าของผลงาน</label><input class="input" id="o"></div><div class="field"><label>รายวิชา/หมวด</label><select class="input" id="c"><option value="">— ผลงานส่วนตัว —</option>${pfGroups().filter(g => !g.personal).map(g => `<option value="${esc(g.key)}" ${g.key === preCourse ? 'selected' : ''}>${esc(g.code)} · ${esc(g.name)}</option>`).join('')}${preCourse && !pfGroups().some(g => g.key === preCourse) ? `<option selected>${esc(preCourse)}</option>` : ''}</select></div></div><div class="field"><label>ผู้ร่วมงาน (คั่นด้วย ,)</label><input class="input" id="cb"></div><div class="field"><label>ทักษะ (คั่นด้วย ,)</label><input class="input" id="sk"></div><div class="field"><label>คำอธิบาย</label><textarea class="input" id="d"></textarea></div><div class="field"><label>ไฟล์ผลงาน</label><input class="input" type="file"></div><div class="error-text" id="err"></div>`, foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก</button>`,
    onMount: (el, close) => $('#ok', el).onclick = () => { const t = $('#t', el).value.trim(); const o = window.SC.student($('#o', el).value.trim()); if (!t) { $('#err', el).textContent = 'กรุณากรอกชื่อผลงาน'; return; } if (!o) { $('#err', el).textContent = 'ไม่พบรหัสนักศึกษา'; return; } const cb = $('#cb', el).value.split(',').map(s => s.trim()).filter(Boolean);
      D().portfolio.unshift({ id: uid('p'), title: t, owner: o.id, ownerName: o.name, collab: cb, skills: $('#sk', el).value.split(',').map(s => s.trim()).filter(Boolean), desc: $('#d', el).value, course: $('#c', el).value, public: false, consent: cb.length ? `รอผู้ร่วมงาน ${cb.length} คน` : 'ครบ', at: new Date().toISOString() }); save(); close(); after(); toast('เพิ่มผลงานแล้ว'); } });

  route('/portfolio', (v) => {
    const draw = () => {
      const gs = pfGroups(); const total = D().portfolio.length; const vw = pfView();
      const card = (g) => `<article class="card pf-group clickable" tabindex="0" data-href="#/portfolio/c/${encodeURIComponent(g.key)}"><div class="course-band pf-band2" style="background:${g.band}"><div class="cb-top"><span class="code">${esc(g.code)}</span><span class="sec">${g.sec ? `กลุ่ม ${esc(g.sec)} · ${esc(g.term)}` : `${g.items.length} ผลงาน`}</span></div><h3 class="cb-name">${esc(g.name)}</h3></div><div class="pf-gbody"><div class="pf-kind">${g.personal ? 'ผลงานนอกรายวิชา' : g.custom ? 'หมวดที่สร้างใหม่' : 'ล้อจากรายวิชาที่สอน'}</div><div class="pf-stats"><span>${ic('award')}${g.items.length} ผลงาน</span><span>${ic('globe')}เผยแพร่ ${g.pub}</span><span class="${g.wait ? 'warn-text' : ''}">${ic('clock')}รออนุญาต ${g.wait}</span></div><div class="chips">${g.skills.slice(0, 4).map(s => `<span class="chip">${esc(s)}</span>`).join('') || '<span class="small faint">ยังไม่มีผลงาน</span>'}</div><div class="pf-more">ดูผลงาน${ic('arrowRight')}</div></div></article>`;
      const row = (g) => `<tr class="course-row" tabindex="0" data-href="#/portfolio/c/${encodeURIComponent(g.key)}"><td><span class="course-dot" style="background:${g.band}"></span><b class="${g.personal ? '' : 'mono'}">${esc(g.code)}</b></td><td class="cr-name">${esc(g.name)}</td><td class="num mono">${g.items.length}</td><td class="num mono">${g.pub}</td><td class="num mono ${g.wait ? 'warn-text' : ''}">${g.wait}</td><td class="pf-skills">${g.skills.slice(0, 3).map(s => `<span class="chip">${esc(s)}</span>`).join('') || '<span class="faint">–</span>'}</td><td class="ctr"><span class="pf-go">${ic('arrowRight')}</span></td></tr>`;
      v.innerHTML = back('', 'แฟ้มสะสมผลงาน', 'ผลงานนักศึกษาแยกตามรายวิชา เลือกรายวิชาเพื่อดูผลงาน ผลงานกลุ่มต้องได้รับอนุญาตจากผู้ร่วมงานก่อนเผยแพร่', `<a class="btn btn-ghost" href="#/gallery">${ic('globe')}ดูคลังสาธารณะ</a><button class="btn btn-ghost" id="addG">${ic('book')}เพิ่มรายวิชา</button><button class="btn btn-primary" id="add">${ic('plus')}เพิ่มผลงาน</button>`)
        + `<div class="flex mb"><span class="small muted-text">ทั้งหมด <b style="color:var(--ink)">${total}</b> ผลงาน จาก ${gs.filter(g => g.items.length).length} กลุ่ม</span><div class="spacer"></div>${pfToggle()}</div>`
        + (vw === 'list' ? `<section class="card"><div class="table-wrap"><table class="tbl pf-tbl"><thead><tr><th>รายวิชา</th><th>ชื่อรายวิชา</th><th class="num">ผลงาน</th><th class="num">เผยแพร่</th><th class="num">รออนุญาต</th><th>ทักษะเด่น</th><th></th></tr></thead><tbody>${gs.map(row).join('')}</tbody></table></div></section>` : `<div class="grid g3">${gs.map(card).join('')}</div>`);
      bindPf(v, draw); $('#add').onclick = () => addWork('', draw); $('#addG').onclick = () => groupModal(D().courses[0]?.id || '');
    };
    draw();
  }, { nav: '/portfolio', crumbs: () => '<b>แฟ้มสะสมผลงาน</b>' });

  route('/portfolio/c/:key', (v, p) => {
    const draw = () => {
      const g = pfGroup(p.key);
      if (!g) { v.innerHTML = back('/portfolio', 'ไม่พบรายวิชา') + '<div class="card card-pad empty">ไม่พบกลุ่มผลงานนี้</div>'; return; }
      const vw = pfView();
      const row = (w) => `<tr class="course-row" tabindex="0" data-href="#/portfolio/w/${w.id}"><td><a href="#/portfolio/w/${w.id}"><b>${esc(w.title)}</b></a><div class="small faint pf-desc">${esc(w.desc || '')}</div></td><td>${esc(w.ownerName)}${w.collab.length ? `<div class="small faint">+ ผู้ร่วมงาน ${w.collab.length} คน</div>` : ''}</td><td class="pf-skills">${w.skills.slice(0, 3).map(s => `<span class="chip">${esc(s)}</span>`).join('')}</td><td>${pubBadge(w)}</td><td class="small">${consentTxt(w)}</td><td class="ctr mono">${scoreTxt(w)}</td><td class="pf-act">${pubBtn(w)}<button class="icon-btn" data-del="${w.id}" aria-label="ลบผลงาน">${ic('trash')}</button></td></tr>`;
      v.innerHTML = back('/portfolio', `${g.personal ? '' : esc(g.code) + ' · '}${esc(g.personal ? g.code : g.name)}`, `${g.items.length} ผลงาน · เผยแพร่ ${g.pub} · รอการอนุญาต ${g.wait}`, `${g.linked ? `<button class="btn btn-ghost" id="impC">${ic('download')}นำเข้างานจากรายวิชา</button>` : ''}${g.explicit && !g.items.length ? `<button class="btn btn-ghost" id="delG">${ic('trash')}ลบหมวด</button>` : ''}<button class="btn btn-primary" id="add">${ic('plus')}เพิ่มผลงาน</button>`)
        + `<div class="flex mb"><span class="pf-sum"><b>${g.items.length}</b> ผลงาน <span class="dot-sep">·</span> เผยแพร่ <b>${g.pub}</b> <span class="dot-sep">·</span> รอการอนุญาต <b class="${g.wait ? 'warn-text' : ''}">${g.wait}</b></span><div class="spacer"></div>${pfToggle()}</div>`
        + (!g.items.length ? `<div class="card card-pad"><div class="empty">${ic('award')}<p>ยังไม่มีผลงานในกลุ่มนี้</p></div></div>` : vw === 'list' ? `<section class="card"><div class="table-wrap"><table class="tbl pf-tbl"><thead><tr><th>ชื่อผลงาน</th><th>เจ้าของผลงาน</th><th>ทักษะ</th><th>สถานะ</th><th>การอนุญาต</th><th class="ctr">คะแนน</th><th></th></tr></thead><tbody>${g.items.map(row).join('')}</tbody></table></div></section>` : `<div class="grid g3">${g.items.map(w => workCard(w, true)).join('')}</div>`);
      bindPf(v, draw); $('#add').onclick = () => addWork(g.personal ? '' : g.key, draw); if ($('#impC')) $('#impC').onclick = () => groupModal(g.cid); if ($('#delG')) $('#delG').onclick = async () => { if (await confirmBox('ลบหมวด', `ลบ ${g.code} ออกจากแฟ้มผลงานหรือไม่`, 'ลบ')) { D().pfGroups = pfDefs().filter(d => d.key !== g.key); save(); toast('ลบหมวดแล้ว'); location.hash = '/portfolio'; } };
    };
    draw();
  }, { nav: '/portfolio', crumbs: (p) => { const g = pfGroup(p.key); return `<a href="#/portfolio">แฟ้มสะสมผลงาน</a> <span>/</span> <b>${esc(g ? g.code : '')}</b>`; } });

  const linkable = (w) => { if (w.src || !w.course) return []; const cs = D().courses.filter(c => c.code === w.course && D().enroll[c.id]?.includes(w.owner)); return cs.flatMap(c => D().assignments.filter(a => a.courseId === c.id).map(a => ({ a, c }))); };
  const scoreCard = (w) => { const i = pfScore(w); const opts = linkable(w);
    return `<section class="card card-pad pf-score"><h3>${ic('star')}คะแนนผลงาน</h3><div class="pf-scrow"><input class="input mono" id="wsc" inputmode="decimal" value="${i.value ?? ''}" placeholder="${i.mixed ? 'ต่างกัน' : '–'}" aria-label="คะแนน"><span class="pf-of">/</span>${i.linked ? `<span class="pf-max mono">${i.max}</span>` : `<input class="input mono pf-maxin" id="wmax" inputmode="decimal" value="${i.max}" aria-label="คะแนนเต็ม">`}<button class="btn btn-primary btn-sm" id="wSave">${ic('check')}บันทึก</button></div><div class="error-text" id="wErr"></div>
      ${i.linked ? `<div class="pf-sync">${ic('link')}<div>บันทึกลงสมุดคะแนนอัตโนมัติ<br><a href="#/course/${i.c.id}/scores?a=${i.a.id}">${esc(i.c.code)} กลุ่ม ${esc(i.c.section)} · ${esc(i.a.title)}</a>${i.g ? `<br><span class="faint">ให้คะแนนทั้ง ${esc(i.g.name)} ${i.members.length} คน</span>` : ''}${i.mixed ? '<br><span class="warn-text">สมาชิกมีคะแนนต่างกัน บันทึกที่นี่จะให้ทุกคนเท่ากัน</span>' : ''}</div></div>`
      : opts.length ? `<div class="pf-sync off"><div>ผลงานนี้ยังไม่ได้เชื่อมกับงานในรายวิชา<div class="flex mt-s"><select class="input input-sm" id="wLinkA">${opts.map(o => `<option value="${o.a.id}">${esc(o.a.title)} (เต็ม ${o.a.max})</option>`).join('')}</select><button class="btn btn-ghost btn-sm" id="wLink">${ic('link')}เชื่อม</button></div></div></div>` : '<div class="pf-sync off"><div>คะแนนเก็บไว้กับผลงานนี้ (ไม่ได้เชื่อมกับสมุดคะแนน)</div></div>'}</section>`; };
  const bindScore = (w, redraw) => {
    const sv = () => { const i = pfScore(w); const v = $('#wsc').value.trim(); const mx = i.linked ? i.max : Number($('#wmax').value); const err = (m) => { $('#wErr').textContent = m; };
      if (!i.linked && (!(mx > 0))) return err('คะแนนเต็มต้องมากกว่า 0');
      const n = v === '' ? null : Number(v); if (n != null && (isNaN(n) || n < 0 || n > mx)) return err(`คะแนนต้องอยู่ระหว่าง 0–${mx}`);
      pfSetScore(w, n, i.linked ? null : mx); toast(i.linked ? `บันทึกคะแนนลงสมุดคะแนน ${i.c.code} แล้ว` : 'บันทึกคะแนนแล้ว'); redraw(); };
    $('#wSave').onclick = sv; $('#wsc').onkeydown = (e) => { if (e.key === 'Enter') sv(); };
    if ($('#wLink')) $('#wLink').onclick = () => { const a = D().assignments.find(x => x.id === $('#wLinkA').value); const g = a.type === 'group' ? (D().groups[a.courseId] || []).find(x => x.members.includes(w.owner)) : null;
      if (w.score != null) { const sc = D().scores[a.id] = D().scores[a.id] || {}; (g ? g.members : [w.owner]).forEach(m => { const nv = Math.round(w.score / (w.max || 100) * a.max * 100) / 100; if (sc[m] == null) { sc[m] = nv; window.SC.logScore?.(a.courseId, a.id, m, null, nv, 'แฟ้มสะสมผลงาน', w.title); } }); }
      w.src = a.id + '|' + (g ? g.id : w.owner); save(); toast('เชื่อมกับงานในรายวิชาแล้ว'); redraw(); };
  };
  route('/portfolio/w/:id', (v, p) => {
    const draw = () => {
      const w = D().portfolio.find(x => x.id === p.id);
      if (!w) { v.innerHTML = back('/portfolio', 'ไม่พบผลงาน') + '<div class="card card-pad empty">ผลงานนี้อาจถูกลบแล้ว</div>'; return; }
      const g = pfGroup(pfKey(w)); const gh = `#/portfolio/c/${encodeURIComponent(pfKey(w))}`;
      const sib = g.items; const i = sib.findIndex(x => x.id === w.id); const prev = sib[i - 1], next = sib[i + 1];
      const st = window.SC.student ? window.SC.student(w.owner) : null;
      v.innerHTML = back(gh.slice(1), esc(w.title), `${g.personal ? 'ผลงานส่วนตัว' : esc(g.code) + ' ' + esc(g.name)}`, `${pubBtn(w)}<button class="btn btn-ghost" data-del="${w.id}" data-after="${gh}">${ic('trash')}ลบ</button>`)
        + `<div class="pf-detail"><section class="card pf-main"><div class="pf-hero" style="background:${g.band}">${ic('award')}<span class="code">${esc(g.code)}</span></div><div class="card-pad"><div class="flex">${pubBadge(w)}${w.collab.length ? '<span class="badge b-blue">งานกลุ่ม</span>' : '<span class="badge b-grey">งานเดี่ยว</span>'}</div><h3 class="mt-s">รายละเอียดผลงาน</h3><p class="pf-text">${esc(w.desc || 'ไม่มีคำอธิบาย')}</p>${w.link ? `<a class="btn btn-soft btn-sm mt-s" href="${esc(w.link)}" target="_blank" rel="noopener">${ic('link')}เปิดไฟล์/ลิงก์ผลงาน</a>` : ''}<h3 class="mt">ทักษะที่ได้</h3><div class="chips">${w.skills.map(s => `<span class="chip">${esc(s)}</span>`).join('') || '<span class="faint small">–</span>'}</div></div></section>`
        + `<div class="pf-sidecol">${scoreCard(w)}<aside class="card card-pad pf-side"><dl class="pf-meta"><dt>เจ้าของผลงาน</dt><dd><b>${esc(w.ownerName)}</b><div class="small faint mono">${esc(w.owner)}${st && st.email ? ' · ' + esc(st.email) : ''}</div></dd><dt>ผู้ร่วมงาน</dt><dd>${w.collab.length ? w.collab.map(esc).join('<br>') : '<span class="faint">–</span>'}</dd><dt>รายวิชา</dt><dd><a href="${gh}">${esc(g.personal ? 'ผลงานส่วนตัว' : g.code + ' ' + g.name)}</a></dd><dt>สถานะ</dt><dd>${pubBadge(w)}</dd><dt>การอนุญาต</dt><dd>${consentTxt(w)}</dd>${w.at ? `<dt>เพิ่มเมื่อ</dt><dd>${fmtDate(w.at.slice(0, 10))}</dd>` : ''}</dl></aside></div></div>`
        + `<div class="pf-nav">${prev ? `<a class="btn btn-ghost btn-sm" href="#/portfolio/w/${prev.id}">${ic('arrowLeft')}${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="btn btn-ghost btn-sm" href="#/portfolio/w/${next.id}">${esc(next.title)}${ic('arrowRight')}</a>` : ''}</div>`;
      bindPf(v, draw); bindScore(w, draw);
    };
    draw();
  }, { nav: '/portfolio', crumbs: (p) => { const w = D().portfolio.find(x => x.id === p.id); const k = w ? pfKey(w) : ''; const g = w ? pfGroup(k) : null; return `<a href="#/portfolio">แฟ้มสะสมผลงาน</a> <span>/</span> ${g ? `<a href="#/portfolio/c/${encodeURIComponent(k)}">${esc(g.code)}</a> <span>/</span> ` : ''}<b>${esc(w ? w.title : '')}</b>`; } });

  route('/gallery', (root) => {
    const items = D().portfolio.filter(p => p.public && p.consent === 'ครบ');
    root.innerHTML = `<div class="public" style="align-items:stretch"><div style="max-width:1180px;margin:0 auto;width:100%"><div class="flex mb" style="justify-content:space-between"><div class="brand" style="padding:0"><div class="brand-mark">SPU</div><div><div class="brand-name">SmartClass Showcase</div><div class="brand-sub">คลังผลงานนักศึกษา</div></div></div><a class="btn btn-ghost btn-sm" href="#/">${ic('arrowLeft')}กลับ</a></div><div class="hero"><div style="position:relative;z-index:1"><div class="gold-line"></div><h1>ผลงานที่ได้รับการเผยแพร่</h1><p>ผลงานคัดสรรจากนักศึกษาที่ได้รับอนุญาตจากเจ้าของและผู้ร่วมงานครบถ้วน</p></div></div>${window.SC.viewBar('gallery', `<span class="small muted-text">ทั้งหมด <b style="color:var(--ink)">${items.length}</b> ผลงาน</span>`)}${!items.length ? '<div class="card empty">ยังไม่มีผลงานเผยแพร่</div>' : window.SC.viewOf('gallery') === 'list' ? `<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>ผลงาน</th><th>เจ้าของผลงาน</th><th>ผู้ร่วมงาน</th><th>รายวิชา</th><th>ทักษะ</th></tr></thead><tbody>${items.map(p => `<tr><td class="wrap"><b style="font-weight:500">${esc(p.title)}</b></td><td>${esc(p.ownerName || '')}</td><td class="small">${esc((p.collab || []).join(', ') || '–')}</td><td class="small">${esc(pfLabel(p) || '–')}</td><td class="small">${(p.skills || []).map(x => `<span class="badge b-grey">${esc(x)}</span>`).join(' ') || '–'}</td></tr>`).join('')}</tbody></table></div></section>` : `<div class="grid g3">${items.map(p => workCard(p, false)).join('')}</div>`}</div></div>`;
    window.SC.bindView(root, () => window.SC.render());
  }, { public: true });
})();
