/* พื้นที่เสริมการสอน: เครื่องมือในชั้นเรียน กิจกรรม ฟอร์ม ผลงาน */
(function () {
  const { ic, $, $$, esc, fmtDate, fmtTime, fmtDT, today, uid, nowLocal, toast, modal, confirmBox, qrModal, exportRows, parseCSV, D, course, courseStudents, route, go, render, pageHead, save } = window.SC;
  const back = (h, t, sub = '', actions = '') => pageHead({ title: t, sub, back: h, actions });
  const ACC = ['#2563C9', '#0EA5A4', '#F59E0B', '#E11D48', '#7C3AED', '#16A34A', '#0284C7', '#EA580C'];

  /* ---------- กิจกรรมในชั้นเรียน (เมนูเดียว ไม่มีหน้ารวมซ้ำกับแถบด้านข้าง) ---------- */
  route('/tools/classroom', () => { location.replace('#/tools'); }, { nav: '/tools' });
  route('/tools', (v) => {
    const GROUPS = [
      ['live', 'กิจกรรมสด', 'นักศึกษาส่งคำตอบจากมือถือผ่าน QR แล้วผลขึ้นจอทันที', [['wordcloud', 'cloud', 'Word Cloud', 'รวมคำตอบสั้นเป็นภาพกลุ่มคำ', '#2563C9'], ['poll', 'poll', 'Live Poll', 'โหวตตัวเลือกและดูผลทันที', '#0EA5A4'], ['board', 'wall', 'Brainstorm Board', 'ระดมความคิดด้วยโน้ตแยกหมวด', '#F59E0B'], ['livewall', 'megaphone', 'แชตสด (Live Wall)', 'ข้อความขึ้นจอสด พร้อมซ่อนข้อความ', '#E11D48']]],
      ['game', 'เกมและการแข่งขัน', 'เกมตอบคำถามบนจอใหญ่และกระดานนับคะแนนทีม', [['sanook', 'star', 'SPU SANOOK', 'เกมตอบคำถามแข่งเป็นทีมบนจอใหญ่', '#7C3AED'], ['flags', 'globe', 'ทายธงชาติ', 'ดูธงแล้วเลือกชื่อประเทศให้ถูก', '#16A34A'], ['words', 'bulb', 'เกมภาษา', 'เรียงตัวอักษรเป็นคำศัพท์ภาษาอังกฤษ', '#EA580C'], ['scoreboard', 'trophy', 'กระดานคะแนนทีม', 'ตั้งชื่อทีมและนับคะแนนแข่งขันในห้อง', '#0284C7']]],
      ['random', 'เครื่องมือสุ่ม', 'สุ่มชื่อ สุ่มคำถาม และแบ่งกลุ่มจากรายชื่อในรายวิชา', [['wheel', 'shuffle', 'วงล้อสุ่ม', 'สุ่มชื่อหรือหัวข้อ ไม่ซ้ำได้', '#E11D48'], ['box', 'gift', 'กล่องสุ่ม', 'จับฉลากทีละรายการ', '#7C3AED'], ['groups', 'users', 'สุ่มกลุ่ม', 'แบ่งกลุ่มสมดุลจากรายชื่อ', '#16A34A']]],
      ['time', 'จับเวลา', 'นาฬิกาแบบเต็มจอสำหรับกิจกรรมและการสอบ', [['timer', 'timer', 'นาฬิกาจับเวลา', 'จับเวลาถอยหลัง ตั้งเวลาเองได้ มีเสียงเตือน', '#EA580C'], ['examclock', 'clock', 'นาฬิกาจับเวลาสอบ', 'เวลาปัจจุบันและเวลาที่เหลือแบบเต็มจอ', '#12305A']]],
    ];
    const tile = ([k, i, t, s, col]) => `<a class="tool-tile" href="#/tools/${k}"><span class="ic" style="background:${col}">${ic(i)}</span><span class="tx"><b>${t}</b><small>${s}</small></span><span class="go">${ic('arrowRight')}</span></a>`;
    const sec = ([k, t, s, xs]) => `<section class="tool-group"><div class="tool-group-h"><h3>${t}</h3><p class="small muted-text">${s}</p></div><div class="tool-grid">${xs.map(tile).join('')}</div></section>`;
    v.innerHTML = pageHead({ title: 'กิจกรรมในชั้นเรียน', sub: 'กิจกรรมสด เกม เครื่องมือสุ่ม และนาฬิกาจับเวลาสำหรับใช้ในห้องเรียน' }) +
      `<div class="tool-hero"><div><h2>เลือกกิจกรรมสำหรับคาบเรียนนี้</h2><p>ทุกเครื่องมือมีปุ่ม "เต็มจอ" สำหรับขึ้นจอโปรเจกเตอร์</p></div><div class="tool-jump">${GROUPS.map(([k, t]) => `<a href="#tg-${k}" data-jump="${k}">${t}</a>`).join('')}</div></div>` +
      sec(GROUPS[0]).replace('<section class="tool-group">', '<section class="tool-group" id="tg-live">') + GROUPS.slice(1).map(g => sec(g).replace('<section class="tool-group">', `<section class="tool-group" id="tg-${g[0]}">`)).join('');
    $$('[data-jump]', v).forEach(a => a.onclick = (e) => { e.preventDefault(); $('#tg-' + a.dataset.jump).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }, { nav: '/tools', crumbs: () => '<b>กิจกรรมในชั้นเรียน</b>' });
  const cr = (t) => () => `<a href="#/tools">กิจกรรมในชั้นเรียน</a> / <b>${t}</b>`;
  /* ปุ่มเต็มจอ: ขยายพื้นที่เนื้อหาของหน้าเครื่องมือขึ้นจอโปรเจกเตอร์ */
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-fs]'); if (!b) return; const el = document.getElementById('view');
    if (document.fullscreenElement) document.exitFullscreen?.(); else if (el && el.requestFullscreen) el.requestFullscreen().catch(() => toast('เบราว์เซอร์นี้ไม่รองรับโหมดเต็มจอ', 'err')); });

  /* คัดลอก / ส่งออกผลการสุ่ม (ใช้ร่วมกันทุกเครื่องมือสุ่ม) */
  const resBtns = (id) => `<button class="btn btn-ghost btn-sm" id="${id}Copy" disabled>${ic('copy')}คัดลอก</button><button class="btn btn-ghost btn-sm" id="${id}Xp" disabled>${ic('download')}ส่งออก</button>`;
  async function copyText(txt) { try { await navigator.clipboard.writeText(txt); } catch (e) { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (er) { } ta.remove(); } toast('คัดลอกผลแล้ว วางใน Excel, LINE หรือเอกสารได้เลย'); }
  const stamp = () => new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const fileDay = () => new Date().toISOString().slice(0, 10);
  function namesFrom(cid) { return cid ? courseStudents(cid).map(s => s.name) : []; }
  const courseOpts = () => `<option value="">— ใส่รายการเอง —</option>` + D().courses.map(c => `<option value="${c.id}">${esc(c.code)} กลุ่ม ${esc(c.section)}</option>`).join('');

  /* Word Cloud, Live Poll, Brainstorm Board และแชตสด อยู่ใน js/live.js (สร้างหัวข้อเองได้) */

  /* ---------- Wheel ---------- */
  route('/tools/wheel', (v) => {
    let items = ['หัวข้อที่ 1', 'หัวข้อที่ 2', 'หัวข้อที่ 3', 'หัวข้อที่ 4', 'หัวข้อที่ 5', 'หัวข้อที่ 6']; let picked = []; let times = []; let rot = 0; let spinning = false;
    v.innerHTML = back('/tools', 'วงล้อสุ่ม', 'สุ่มชื่อนักศึกษาหรือหัวข้อ กดที่วงล้อหรือปุ่มหมุนเพื่อเริ่ม', `<button class="btn btn-ghost" data-fs>${ic('screen')}เต็มจอ</button>`) + `<div class="wh-layout"><section class="card wh-stage">
        <div class="wh-stats"><span class="wh-stat"><b id="whLeft">0</b> เหลือในวงล้อ</span><span class="wh-stat"><b id="whDone">0</b> ถูกเลือกแล้ว</span><span class="wh-stat"><b id="whAll">0</b> ทั้งหมด</span></div>
        <div class="wheel-wrap wh-wheel"><div class="wheel-pointer"></div><canvas id="cv" width="760" height="760"></canvas><button class="wh-hub" id="hub" aria-label="หมุนวงล้อ">หมุน</button></div>
        <div class="wh-result" id="resBox"><span class="small muted-text" id="resL">ผลการสุ่ม</span><div class="result-big" id="res" aria-live="polite">กดหมุนวงล้อเพื่อเริ่มสุ่ม</div></div>
        <div class="wh-actions"><button class="btn btn-primary btn-lg" id="spin">${ic('shuffle')}หมุนวงล้อ</button><button class="btn btn-ghost btn-lg" id="reset">เริ่มรอบใหม่</button></div></section>
      <div class="wh-side"><section class="card wh-panel"><div class="wh-ph"><h3>${ic('edit')}รายการในวงล้อ</h3><span class="badge b-grey" id="whCount">0 รายการ</span></div>
        <div class="field"><label>ดึงรายชื่อจากรายวิชา</label><select class="input" id="src">${courseOpts()}</select></div>
        <div class="field"><label>หรือพิมพ์เอง (หนึ่งบรรทัดต่อหนึ่งรายการ)</label><textarea class="input" id="list" rows="7"></textarea></div>
        <div class="wh-opts"><label class="sv-switch"><input type="checkbox" id="noRep" checked><i></i>สุ่มไม่ซ้ำ (นำรายการที่ถูกเลือกออก)</label><button class="btn btn-ghost btn-sm" id="shuf">${ic('shuffle')}สลับลำดับ</button></div></section>
      <section class="card wh-panel wh-picked"><div class="wh-ph"><h3>${ic('trophy')}ถูกเลือกแล้ว</h3><span class="badge b-grey" id="whPc">0</span></div><ol class="wh-plist" id="picked"></ol><div class="res-bar">${resBtns('wh')}</div></section></div></div>`;
    const cv = $('#cv'); const ctx = cv.getContext('2d');
    const remaining = () => $('#noRep').checked ? items.filter(x => !picked.includes(x)) : items;
    const drawWheel = () => { const its = remaining(); const n = its.length; ctx.clearRect(0, 0, 760, 760); if (!n) { ctx.fillStyle = '#EAF0F7'; ctx.beginPath(); ctx.arc(380, 380, 370, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#5B6B82'; ctx.font = '30px "IBM Plex Sans Thai",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ไม่มีรายการคงเหลือ', 380, 300); return; }
      const step = Math.PI * 2 / n; its.forEach((t, i) => { ctx.beginPath(); ctx.moveTo(380, 380); ctx.arc(380, 380, 370, i * step - Math.PI / 2, (i + 1) * step - Math.PI / 2); ctx.fillStyle = ACC[i % ACC.length]; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); ctx.save(); ctx.translate(380, 380); const ang = i * step + step / 2; ctx.rotate(ang - Math.PI / 2); ctx.fillStyle = '#fff'; ctx.font = `600 ${n > 24 ? 17 : n > 12 ? 22 : 28}px "IBM Plex Sans Thai",sans-serif`; const lbl = t.length > 20 ? t.slice(0, 19) + '…' : t; if (ang > Math.PI) { ctx.rotate(Math.PI); ctx.textAlign = 'left'; ctx.fillText(lbl, -335, 9); } else { ctx.textAlign = 'right'; ctx.fillText(lbl, 335, 9); } ctx.restore(); });
    };
    const drawPicked = () => { $('#picked').innerHTML = picked.map((p, k) => `<li><span class="n">${k + 1}</span><span class="t">${esc(p)}</span></li>`).join('') || '<li class="wh-empty">ยังไม่มีผลการสุ่ม</li>'; $('#whPc').textContent = picked.length; $('#whLeft').textContent = remaining().length; $('#whDone').textContent = picked.length; $('#whAll').textContent = items.length; $('#whCount').textContent = items.length + ' รายการ'; $('#whCopy').disabled = $('#whXp').disabled = !picked.length; };
    const sync = () => { $('#list').value = items.join('\n'); drawPicked(); drawWheel(); };
    $('#list').oninput = () => { items = $('#list').value.split('\n').map(s => s.trim()).filter(Boolean); { const keep = picked.map((p, k) => [p, times[k]]).filter(([p]) => items.includes(p)); picked = keep.map(x => x[0]); times = keep.map(x => x[1]); } drawPicked(); drawWheel(); };
    $('#src').onchange = (e) => { if (e.target.value) { items = namesFrom(e.target.value); picked = []; times = []; rot = 0; cv.style.transition = 'none'; cv.style.transform = 'rotate(0)'; sync(); } };
    $('#noRep').onchange = () => { drawWheel(); drawPicked(); };
    $('#shuf').onclick = () => { for (let k = items.length - 1; k > 0; k--) { const r = Math.floor(Math.random() * (k + 1)); [items[k], items[r]] = [items[r], items[k]]; } sync(); };
    const idle = () => { $('#res').textContent = 'กดหมุนวงล้อเพื่อเริ่มสุ่ม'; $('#resBox').classList.remove('win'); };
    $('#reset').onclick = () => { picked = []; times = []; idle(); cv.style.transition = 'none'; rot = 0; cv.style.transform = 'rotate(0)'; sync(); };
    $('#spin').onclick = () => { if (spinning) return; const its = remaining(); if (!its.length) { toast('ไม่มีรายการคงเหลือ กด “เริ่มรอบใหม่”', 'err'); return; } spinning = true; $('#resBox').classList.remove('win'); $('#resBox').classList.add('spinning'); $('#res').textContent = 'กำลังหมุน…';
      const idx = Math.floor(Math.random() * its.length); const step = 360 / its.length; const target = 360 - (idx * step + step / 2);
      cv.style.transition = 'none'; cv.style.transform = `rotate(${rot % 360}deg)`; void cv.offsetWidth; rot = (rot % 360) + 360 * 6 + ((target - rot % 360) + 360) % 360; cv.style.transition = ''; cv.style.transform = `rotate(${rot}deg)`;
      setTimeout(() => { spinning = false; const w = its[idx]; $('#res').textContent = w; $('#resBox').classList.remove('spinning'); void $('#resBox').offsetWidth; $('#resBox').classList.add('win'); picked.push(w); times.push(stamp()); if ($('#noRep').checked) { rot = 0; cv.style.transition = 'none'; cv.style.transform = 'rotate(0)'; } drawPicked(); if ($('#noRep').checked) drawWheel(); }, 4300); };
    $('#hub').onclick = () => $('#spin').click();
    $('#whCopy').onclick = () => copyText('ผลการสุ่มวงล้อ\n' + picked.map((p, k) => `${k + 1}. ${p}`).join('\n'));
    $('#whXp').onclick = () => exportRows(`ผลการสุ่มวงล้อ-${fileDay()}`, [['ลำดับ', 'รายการที่ถูกเลือก', 'เวลา'], ...picked.map((p, k) => [k + 1, p, times[k] || ''])]);
    sync();
  }, { nav: '/tools', crumbs: cr('วงล้อสุ่ม') });

  /* ---------- Random box ---------- */
  route('/tools/box', (v) => {
    let items = ['คำถามข้อ 1', 'คำถามข้อ 2', 'คำถามข้อ 3', 'คำถามข้อ 4', 'คำถามข้อ 5']; let out = [], times = [], busy = false;
    v.innerHTML = back('/tools', 'กล่องสุ่ม', '', `<button class="btn btn-ghost" data-fs>${ic('screen')}เต็มจอ</button>`) + `<div class="wh-layout"><section class="card wh-stage bx-stage">
        <div class="wh-stats"><span class="wh-stat"><b id="bxLeft">0</b> เหลือในกล่อง</span><span class="wh-stat"><b id="bxDone">0</b> จับแล้ว</span><span class="wh-stat"><b id="bxAll">0</b> ทั้งหมด</span></div>
        <button class="bx-box" id="boxIc" aria-label="จับฉลาก"><span class="bx-lid"></span><span class="bx-body">${ic('gift')}</span></button>
        <div class="wh-result" id="resBox"><span class="small muted-text" id="resL">ผลการจับฉลาก</span><div class="result-big" id="res" aria-live="polite">กดที่กล่องหรือปุ่มจับฉลากเพื่อเริ่ม</div></div>
        <div class="wh-actions"><button class="btn btn-primary btn-lg" id="draw">${ic('gift')}จับฉลาก</button><button class="btn btn-ghost btn-lg" id="reset">เริ่มรอบใหม่</button></div>
        <div class="bx-chips"><span class="small muted-text">รายการในกล่อง (ขีดฆ่า = จับไปแล้ว)</span><div class="chips" id="chips"></div></div></section>
      <div class="wh-side"><section class="card wh-panel"><div class="wh-ph"><h3>${ic('edit')}รายการในกล่อง</h3><span class="badge b-grey" id="bxCount">0 รายการ</span></div>
        <div class="field"><label>ดึงรายชื่อจากรายวิชา</label><select class="input" id="src">${courseOpts()}</select></div>
        <div class="field" style="margin-bottom:0"><label>หรือพิมพ์เอง (หนึ่งบรรทัดต่อหนึ่งรายการ)</label><textarea class="input" id="list" rows="7"></textarea></div></section>
      <section class="card wh-panel wh-picked"><div class="wh-ph"><h3>${ic('trophy')}ผลการจับฉลาก</h3><span class="badge b-grey" id="bxPc">0</span></div><ol class="wh-plist" id="bxOut"></ol><div class="res-bar">${resBtns('bx')}</div></section></div></div>`;
    const rem = () => items.filter(i => !out.includes(i));
    const idle = (x) => { $('#res').textContent = x || 'กดที่กล่องหรือปุ่มจับฉลากเพื่อเริ่ม'; $('#resBox').classList.remove('win', 'spinning'); };
    const sync = () => { $('#chips').innerHTML = items.map(i => `<span class="chip ${out.includes(i) ? 'out' : ''}">${esc(i)}</span>`).join('') || '<span class="small muted-text">ยังไม่มีรายการ</span>';
      $('#bxLeft').textContent = rem().length; $('#bxDone').textContent = out.length; $('#bxAll').textContent = items.length; $('#bxCount').textContent = items.length + ' รายการ'; $('#bxPc').textContent = out.length;
      $('#bxOut').innerHTML = out.map((p, k) => `<li><span class="n">${k + 1}</span><span class="t">${esc(p)}</span><span class="tm">${times[k] || ''}</span></li>`).join('') || '<li class="wh-empty">ยังไม่มีผลการจับฉลาก</li>'; $('#bxCopy').disabled = $('#bxXp').disabled = !out.length; };
    $('#list').value = items.join('\n'); $('#list').oninput = () => { items = $('#list').value.split('\n').map(s => s.trim()).filter(Boolean); { const keep = out.map((p, k) => [p, times[k]]).filter(([p]) => items.includes(p)); out = keep.map(x => x[0]); times = keep.map(x => x[1]); } sync(); };
    $('#src').onchange = (e) => { if (e.target.value) { items = namesFrom(e.target.value); out = []; times = []; $('#list').value = items.join('\n'); idle(); sync(); } };
    $('#draw').onclick = () => { if (busy) return; const r = rem(); if (!r.length) { idle('จับครบทุกรายการแล้ว กด “เริ่มรอบใหม่”'); return; } busy = true;
      $('#resBox').classList.remove('win'); $('#resBox').classList.add('spinning'); $('#boxIc').classList.add('shake'); let n = 0;
      const t = setInterval(() => { $('#res').textContent = r[Math.floor(Math.random() * r.length)]; if (++n > 16) { clearInterval(t); const w = r[Math.floor(Math.random() * r.length)]; out.push(w); times.push(stamp());
        $('#res').textContent = w; $('#boxIc').classList.remove('shake'); $('#resBox').classList.remove('spinning'); void $('#resBox').offsetWidth; $('#resBox').classList.add('win'); busy = false; sync(); } }, 70); };
    $('#boxIc').onclick = () => $('#draw').click();
    $('#reset').onclick = () => { out = []; times = []; idle(); sync(); };
    $('#bxCopy').onclick = () => copyText('ผลการจับฉลาก\n' + out.map((p, k) => `${k + 1}. ${p}`).join('\n'));
    $('#bxXp').onclick = () => exportRows(`ผลการจับฉลาก-${fileDay()}`, [['ลำดับ', 'รายการที่จับได้', 'เวลา'], ...out.map((p, k) => [k + 1, p, times[k] || ''])]);
    sync();
  }, { nav: '/tools', crumbs: cr('กล่องสุ่ม') });

  /* ---------- Random groups ---------- */
  route('/tools/groups', (v) => {
    let result = [];
    v.innerHTML = back('/tools', 'สุ่มกลุ่ม', '', `<button class="btn btn-ghost" data-fs>${ic('screen')}เต็มจอ</button>`) + `<div class="gp-layout"><section class="card wh-panel gp-set"><div class="wh-ph"><h3>${ic('users')}รายชื่อและการแบ่งกลุ่ม</h3><span class="badge b-grey" id="cnt">0 คน</span></div>
        <div class="field"><label>ดึงรายชื่อจากรายวิชา</label><select class="input" id="src">${courseOpts()}</select></div>
        <div class="field"><label>หรือพิมพ์/วางรายชื่อ (หนึ่งบรรทัดต่อคน วางจาก Excel ได้)</label><textarea class="input" id="list" rows="9" placeholder="สมชาย ใจดี&#10;สมหญิง รักเรียน"></textarea><div class="help">บรรทัดที่ซ้ำกันทุกตัวอักษรจะถูกนับครั้งเดียว</div></div>
        <div class="field"><label>แบ่งโดย</label><div class="seg" id="bySeg"><button type="button" data-by="groups" class="on">กำหนดจำนวนกลุ่ม</button><button type="button" data-by="size">กำหนดคนต่อกลุ่ม</button></div><input type="hidden" id="by" value="groups"></div>
        <div class="field"><label id="nL">จำนวนกลุ่ม</label><div class="gp-step"><button type="button" class="btn btn-ghost" id="nDn" aria-label="ลด">−</button><input class="input mono" type="number" id="n" min="1" value="5"><button type="button" class="btn btn-ghost" id="nUp" aria-label="เพิ่ม">+</button></div></div>
        <div class="gp-est" id="est"></div>
        <button class="btn btn-primary btn-lg gp-go" id="go">${ic('shuffle')}สุ่มกลุ่ม</button></section>
      <section class="card gp-res"><div class="gp-rh"><div><h3>ผลการสุ่มกลุ่ม</h3><span class="small muted-text" id="gpSum">ยังไม่ได้สุ่ม</span></div><span class="grow"></span><button class="btn btn-ghost btn-sm" id="copy" disabled>${ic('copy')}คัดลอก</button><button class="btn btn-ghost btn-sm" id="gxp" disabled>${ic('download')}ส่งออก</button></div>
        <div class="gp-grid" id="out"><div class="gp-empty"><span class="gp-ei">${ic('users')}</span><h4>ผลการสุ่มจะแสดงที่นี่</h4><p class="small muted-text">ใส่รายชื่อทางซ้าย เลือกวิธีแบ่ง แล้วกด "สุ่มกลุ่ม"</p></div></div></section></div>`;
    const names = () => [...new Set($('#list').value.split('\n').map(s => s.split('\t').filter(Boolean).join(' ').trim()).filter(Boolean))];
    const est = () => { const N = names().length; const n = Math.max(1, +$('#n').value || 1); const g = $('#by').value === 'groups' ? n : Math.ceil(N / n); $('#cnt').textContent = `${N} คน`; $('#nL').textContent = $('#by').value === 'groups' ? 'จำนวนกลุ่ม' : 'จำนวนคนต่อกลุ่ม'; const lo = Math.floor(N / g), hi = Math.ceil(N / g); $('#est').innerHTML = N ? `${ic('users')}<span>จะได้ <b>${g} กลุ่ม</b> กลุ่มละ <b>${lo === hi ? lo : lo + '–' + hi} คน</b></span>` : `<span class="muted-text">ยังไม่มีรายชื่อ</span>`; };
    ['list', 'n'].forEach(id => $('#' + id).oninput = est);
    $$('[data-by]').forEach(bt => bt.onclick = () => { $$('[data-by]').forEach(x => x.classList.toggle('on', x === bt)); $('#by').value = bt.dataset.by; est(); });
    $('#nUp').onclick = () => { $('#n').value = (+$('#n').value || 0) + 1; est(); }; $('#nDn').onclick = () => { $('#n').value = Math.max(1, (+$('#n').value || 2) - 1); est(); };
    $('#src').onchange = (e) => { if (e.target.value) { $('#list').value = courseStudents(e.target.value).map(x => x.id + ' ' + x.name).join('\n'); est(); } };
    $('#go').onclick = () => { const N = names(); if (!N.length) { toast('กรุณาใส่รายชื่อ', 'err'); return; } const n = Math.max(1, +$('#n').value || 1); const g = Math.min(N.length, $('#by').value === 'groups' ? n : Math.ceil(N.length / n));
      const sh = [...N]; for (let i = sh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; }
      result = Array.from({ length: g }, () => []); sh.forEach((x, i) => result[i % g].push(x));
      $('#out').innerHTML = result.map((m, i) => `<div class="gp-card" style="--c:${ACC[i % ACC.length]}"><div class="gp-ch"><span class="gp-no">${i + 1}</span><b>กลุ่ม ${i + 1}</b><span class="gp-n">${m.length} คน</span></div><ol>${m.map(x => { const mm = /^(\d{5,})\s+(.+)$/.exec(x); return `<li>${mm ? `<span class="t">${esc(mm[2])}</span><span class="sid">${mm[1]}</span>` : `<span class="t">${esc(x)}</span>`}</li>`; }).join('')}</ol></div>`).join(''); $('#gpSum').textContent = `${N.length} คน · ${g} กลุ่ม · สุ่มเมื่อ ${stamp()}`; $('#go').innerHTML = `${ic('shuffle')}สุ่มใหม่อีกครั้ง`; $('#copy').disabled = $('#gxp').disabled = false; };
    $('#copy').onclick = () => { const t = result.map((m, i) => `กลุ่ม ${i + 1} (${m.length} คน)\n` + m.map((x, k) => `${k + 1}. ${x}`).join('\n')).join('\n\n'); copyText(t); };
    $('#gxp').onclick = () => exportRows(`ผลการสุ่มกลุ่ม-${fileDay()}`, [['กลุ่ม', 'ลำดับในกลุ่ม', 'รหัส', 'ชื่อ'], ...result.flatMap((m, i) => m.map((x, k) => { const mm = /^(\d{5,})\s+(.+)$/.exec(x); return [i + 1, k + 1, mm ? mm[1] : '', mm ? mm[2] : x]; }))]);
    est();
  }, { nav: '/tools', crumbs: cr('สุ่มกลุ่ม') });

  /* ---------- Scoreboard ---------- */
  route('/tools/scoreboard', (v) => {
    const KEY = 'spu-sc-scoreboard', KEY2 = 'spu-sc-scoreboard-opt'; const NAMES = ['ทีมน้ำเงิน', 'ทีมฟ้า', 'ทีมทอง', 'ทีมแดง', 'ทีมม่วง', 'ทีมเขียว', 'ทีมส้ม', 'ทีมชมพู'];
    const TH = [['light', 'สว่าง', '#FFFFFF', '#E2E8F0'], ['navy', 'กรมท่า', '#0B1F3A', '#1E4FA8'], ['night', 'ดำ', '#0A0A0F', '#1F2937'], ['green', 'เขียว', '#052E1C', '#0F7A4A'], ['purple', 'ม่วง', '#2A0B4A', '#6D28D9'], ['maroon', 'เลือดหมู', '#3B0A14', '#8E1B33']];
    let teams; try { teams = JSON.parse(localStorage.getItem(KEY)) } catch (e) { teams = null; } if (!Array.isArray(teams) || !teams.length) teams = NAMES.slice(0, 4).map(n => ({ n, s: 0 }));
    let opt; try { opt = JSON.parse(localStorage.getItem(KEY2)) || {}; } catch (e) { opt = {}; } opt = { title: opt.title || '', theme: opt.theme || 'light', step: opt.step || 1 };
    let hist = [];
    const keep = () => { localStorage.setItem(KEY, JSON.stringify(teams)); localStorage.setItem(KEY2, JSON.stringify(opt)); };
    v.innerHTML = back('/tools', 'กระดานคะแนนทีม', '', `<button class="btn btn-ghost" id="sbFs">${ic('screen')}เต็มจอ</button>`) + `<section class="card sb-tools"><input class="input sb-title-in" id="sbT" placeholder="ชื่อการแข่งขัน เช่น ตอบคำถามท้ายบทที่ 4" value="${esc(opt.title)}" maxlength="80">
        <div class="sb-tg"><span class="small muted-text">ปุ่มคะแนนพิเศษ</span><div class="seg sb-steps">${[2, 3, 5, 20].map(x => `<button type="button" data-step="${x}" class="${x === opt.step ? 'on' : ''}">±${x}</button>`).join('')}</div></div>
        <div class="sb-tg"><span class="small muted-text">โทนสี</span>${TH.map(([k, n, a, b]) => `<button type="button" class="ec-sw ${k === opt.theme ? 'on' : ''}" data-th="${k}" title="${n}" aria-label="โทนสี${n}" style="background:linear-gradient(135deg,${a},${b})"></button>`).join('')}</div>
        <span class="grow"></span><button class="btn btn-ghost btn-sm" id="undo" disabled>ย้อนกลับ</button><button class="btn btn-ghost btn-sm" id="sbDel">ลบทีม</button><button class="btn btn-soft btn-sm" id="sbAdd">${ic('plus')}เพิ่มทีม</button><button class="btn btn-ghost btn-sm" id="rst">รีเซ็ตคะแนน</button>${resBtns('sb').replace(/disabled/g, '')}</section>
      <section class="sb-stage" id="sbS" data-theme="${opt.theme}"><div class="sb-head"><h2 id="sbH"></h2><span class="sb-hint">คลิกชื่อทีมเพื่อแก้ไข · คะแนนจำไว้ในเครื่องนี้</span></div><div class="sb-grid" id="sb"></div></section>`;
    const rankOf = () => { const sorted = [...new Set(teams.map(x => x.s))].sort((a, b) => b - a); return (s) => sorted.indexOf(s) + 1; };
    const draw = () => { const mx = Math.max(...teams.map(x => x.s)); const rk = rankOf(); const st = opt.step;
      $('#sbH').textContent = opt.title; $('#sbH').hidden = !opt.title;
      $('#sb').style.setProperty('--n', teams.length);
      $('#sb').innerHTML = teams.map((x, i) => { const r = rk(x.s); const lead = x.s === mx && mx > 0;
        return `<div class="sb-card ${lead ? 'lead' : ''}" style="--c:${ACC[i % ACC.length]}"><div class="sb-top"><span class="sb-rank">${mx > 0 ? (lead ? ic('trophy') : 'อันดับ ' + r) : 'ทีม ' + (i + 1)}</span></div><input class="sb-name" data-n="${i}" value="${esc(x.n)}" aria-label="ชื่อทีม ${i + 1}" maxlength="24"><div class="sb-score">${x.s}</div><div class="sb-meter"><i style="width:${mx > 0 ? x.s / mx * 100 : 0}%"></i></div><div class="sb-btns"><button class="btn sb-plus" data-i="${i}" data-d="1">+1</button><button class="btn sb-plus2" data-i="${i}" data-d="${st}">+${st}</button><button class="btn sb-minus" data-i="${i}" data-d="-1">−1</button><button class="btn sb-minus" data-i="${i}" data-d="-${st}">−${st}</button></div></div>`; }).join('');
      $$('[data-i]').forEach(b => b.onclick = () => { const x = teams[b.dataset.i]; const before = x.s; x.s = Math.max(0, x.s + +b.dataset.d); if (x.s !== before) hist.push([+b.dataset.i, before]); keep(); draw(); });
      $$('[data-n]').forEach(inp => inp.onchange = () => { teams[inp.dataset.n].n = inp.value.trim() || NAMES[inp.dataset.n % NAMES.length]; keep(); });
      $('#sbDel').disabled = teams.length <= 2; $('#sbAdd').disabled = teams.length >= 8; $('#undo').disabled = !hist.length; };
    $('#sbT').oninput = (e) => { opt.title = e.target.value; keep(); draw(); };
    $$('[data-step]').forEach(b => b.onclick = () => { opt.step = +b.dataset.step; $$('[data-step]').forEach(x => x.classList.toggle('on', x === b)); keep(); draw(); });
    $$('[data-th]').forEach(b => b.onclick = () => { opt.theme = b.dataset.th; $$('[data-th]').forEach(x => x.classList.toggle('on', x === b)); $('#sbS').dataset.theme = opt.theme; keep(); });
    $('#undo').onclick = () => { const h = hist.pop(); if (h && teams[h[0]]) { teams[h[0]].s = h[1]; keep(); } draw(); };
    $('#sbAdd').onclick = () => { teams.push({ n: NAMES[teams.length % NAMES.length], s: 0 }); hist = []; keep(); draw(); };
    $('#sbDel').onclick = () => { teams.pop(); hist = []; keep(); draw(); };
    $('#rst').onclick = async () => { if (await confirmBox('รีเซ็ตคะแนน', 'ตั้งคะแนนทุกทีมกลับเป็น 0', 'รีเซ็ต')) { teams.forEach(x => x.s = 0); hist = []; keep(); draw(); } };
    const ranked = () => { const rk = rankOf(); return teams.map(x => ({ ...x, r: rk(x.s) })).sort((a, b) => a.r - b.r); };
    $('#sbCopy').onclick = () => copyText((opt.title || 'ผลคะแนนทีม') + '\n' + ranked().map(x => `${x.r}. ${x.n} ${x.s} คะแนน`).join('\n'));
    $('#sbXp').onclick = () => exportRows(`คะแนนทีม-${fileDay()}`, [['อันดับ', 'ทีม', 'คะแนน'], ...ranked().map(x => [x.r, x.n, x.s])]);
    $('#sbFs').onclick = () => document.fullscreenElement ? document.exitFullscreen?.() : $('#sbS').requestFullscreen?.().catch(() => toast('เบราว์เซอร์นี้ไม่รองรับโหมดเต็มจอ', 'err'));
    draw();
  }, { nav: '/tools', crumbs: cr('กระดานคะแนนทีม') });

  /* ---------- Timer ---------- */
  route('/tools/timer', (v) => {
    let mode = 'down', total = 300, left = 300, up = 0, t = null, laps = [], sound = localStorage.getItem('spu-sc-timer-sound') !== '0';
    const fmt = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(x).padStart(2, '0'); };
    const beep = () => { if (!sound) return; try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, .35, .7].forEach(d => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.25, a.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + d + .3); o.start(a.currentTime + d); o.stop(a.currentTime + d + .3); }); } catch (e) { } };
    const R = 140, C = 2 * Math.PI * R;
    const TH = [['light', 'สว่าง', '#FFFFFF', '#E2E8F0'], ['navy', 'กรมท่า', '#0B1F3A', '#1E4FA8'], ['night', 'ดำ', '#0A0A0F', '#1F2937'], ['green', 'เขียว', '#052E1C', '#0F7A4A'], ['purple', 'ม่วง', '#2A0B4A', '#6D28D9'], ['maroon', 'เลือดหมู', '#3B0A14', '#8E1B33']];
    const th0 = localStorage.getItem('spu-sc-timer-theme') || 'light';
    v.innerHTML = back('/tools', 'นาฬิกาจับเวลา', '', `<button class="btn btn-ghost" id="tmFs">${ic('screen')}เต็มจอ</button>`) + `<div class="wh-layout tm-layout"><section class="card wh-stage tm-stage" id="tc" data-theme="${th0}">
        <div class="seg tm-mode"><button type="button" data-mode="down" class="on">นับถอยหลัง</button><button type="button" data-mode="up">จับเวลาเดินหน้า</button></div>
        <input class="tm-title" id="tmT" placeholder="พิมพ์ชื่อกิจกรรม เช่น ทำแบบฝึกหัดบทที่ 3" maxlength="80" aria-label="ชื่อกิจกรรม">
        <div class="tm-ring"><svg viewBox="0 0 320 320" aria-hidden="true"><circle cx="160" cy="160" r="${R}" class="tm-track"/><circle cx="160" cy="160" r="${R}" class="tm-arc" id="arc" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg>
          <div class="tm-in"><div class="timer-face" id="face" aria-live="off">05:00</div><div class="tm-label" id="tml">พร้อมเริ่ม</div><div class="tm-end small muted-text" id="tmEnd"></div></div></div>
        <div class="wh-actions"><button class="btn btn-primary btn-lg tm-main" id="ss">${ic('timer')}เริ่ม</button><button class="btn btn-ghost btn-lg" id="add1">+1 นาที</button><button class="btn btn-ghost btn-lg" id="lap">จดเวลา</button><button class="btn btn-ghost btn-lg" id="rs">รีเซ็ต</button></div>
        <div class="tm-over" id="over" hidden><div><div class="tm-over-t">หมดเวลา!</div><div class="tm-over-s" id="overS"></div><button class="btn btn-lg" id="overX">ปิด</button></div></div><p class="tm-fshint">กด Space เพื่อเริ่ม/หยุด · Esc เพื่อออกจากโหมดเต็มจอ</p><p class="small muted-text tm-keys">คีย์ลัด: <kbd>Space</kbd> เริ่ม/หยุด · <kbd>R</kbd> รีเซ็ต · <kbd>L</kbd> จดเวลา · <kbd>F</kbd> เต็มจอ</p></section>
      <div class="wh-side"><section class="card wh-panel" id="setP"><div class="wh-ph"><h3>${ic('timer')}ตั้งเวลา</h3></div>
        <div class="tm-presets">${[1, 2, 3, 5, 10, 15, 20, 30].map(m => `<button class="btn btn-soft btn-sm" data-m="${m}">${m} นาที</button>`).join('')}</div>
        <div class="field mt"><label>กำหนดเอง (นาที : วินาที)</label><div class="tm-custom"><input class="input mono" id="cm" type="number" min="0" max="600" value="5" aria-label="นาที"><span>:</span><input class="input mono" id="cs" type="number" min="0" max="59" value="0" aria-label="วินาที"><button class="btn btn-primary" id="cset">ตั้งเวลา</button></div></div>
        <div class="tm-opts"><label class="sv-switch"><input type="checkbox" id="snd" ${sound ? 'checked' : ''}><i></i>เสียงเตือนเมื่อหมดเวลา</label></div>
        <div class="ec-themes"><span class="small muted-text">โทนสี</span>${TH.map(([k, n, a, b]) => `<button type="button" class="ec-sw ${k === th0 ? 'on' : ''}" data-th="${k}" title="${n}" aria-label="โทนสี${n}" style="background:linear-gradient(135deg,${a},${b})"></button>`).join('')}</div></section>
      <section class="card wh-panel wh-picked"><div class="wh-ph"><h3>${ic('clock')}บันทึกเวลา</h3><span class="badge b-grey" id="lapN">0</span></div><ol class="wh-plist" id="laps"></ol><div class="res-bar">${resBtns('lp')}</div></section></div></div>
`;
    const elapsed = () => mode === 'down' ? total - left : up;
    const draw = () => { const c = $('#tc'); const sec = mode === 'down' ? left : up; $('#face').textContent = fmt(sec);
      const frac = mode === 'down' ? (total ? left / total : 0) : (up % 60) / 60; $('#arc').style.strokeDashoffset = String(C * (1 - frac));
      c.classList.toggle('warn', mode === 'down' && left > 10 && left <= Math.max(30, total * .2)); c.classList.toggle('crit', mode === 'down' && left > 0 && left <= 10); c.classList.toggle('done', mode === 'down' && left <= 0);
      $('#face').classList.toggle('long', sec >= 3600);
      $('#tmEnd').textContent = t && mode === 'down' ? 'สิ้นสุดเวลา ' + new Date(Date.now() + left * 1000).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.' : '';
      $('#lapN').textContent = laps.length; $('#laps').innerHTML = laps.map((l, k) => `<li><span class="n">${k + 1}</span><span class="t mono">${fmt(l.at)}</span><span class="tm">+${fmt(l.d)}</span></li>`).join('') || `<li class="wh-empty">กด "จดเวลา" เพื่อบันทึกเวลาระหว่างทำกิจกรรม</li>`;
      $('#lpCopy').disabled = $('#lpXp').disabled = !laps.length; $('#add1').hidden = mode === 'up'; };
    const label = (x) => { $('#tml').textContent = x; };
    const stop = (why) => { clearInterval(t); t = null; $('#ss').innerHTML = `${ic('timer')}${elapsed() > 0 && !(mode === 'down' && left <= 0) ? 'ทำต่อ' : 'เริ่ม'}`; $('#tc').classList.remove('run'); if (why) label(why); draw(); };
    const set = (sec) => { mode = 'down'; $$('[data-mode]').forEach(x => x.classList.toggle('on', x.dataset.mode === 'down')); $('#setP').classList.remove('dim'); stop(); total = left = Math.max(1, sec); laps = []; $('#over').hidden = true; draw(); label('พร้อมเริ่ม'); };
    $$('[data-m]').forEach(b => b.onclick = () => set(+b.dataset.m * 60));
    $('#cset').onclick = () => set((+$('#cm').value || 0) * 60 + Math.min(59, +$('#cs').value || 0));
    $$('[data-mode]').forEach(b => b.onclick = () => { if (b.dataset.mode === mode) return; stop(); mode = b.dataset.mode; $$('[data-mode]').forEach(x => x.classList.toggle('on', x === b)); up = 0; left = total; laps = []; $('#setP').classList.toggle('dim', mode === 'up'); draw(); label(mode === 'up' ? 'จับเวลาเดินหน้า พร้อมเริ่ม' : 'พร้อมเริ่ม'); stop(); });
    $('#add1').onclick = () => { left += 60; total = Math.max(total, left); $('#over').hidden = true; draw(); };
    $('#snd').onchange = (e) => { sound = e.target.checked; localStorage.setItem('spu-sc-timer-sound', sound ? '1' : '0'); };
    $('#lap').onclick = () => { const at = elapsed(); if (at <= 0) return toast('เริ่มจับเวลาก่อนจึงจดเวลาได้', 'err'); laps.push({ at, d: at - (laps.length ? laps[laps.length - 1].at : 0), clock: stamp() }); draw(); };
    $('#ss').onclick = () => { if (t) return stop('หยุดชั่วคราว'); if (mode === 'down' && left <= 0) left = total; $('#over').hidden = true; $('#ss').innerHTML = `${ic('timer')}หยุด`; $('#tc').classList.add('run'); label(mode === 'down' ? 'กำลังนับถอยหลัง' : 'กำลังจับเวลา');
      t = setInterval(() => { if (!document.body.contains($('#face'))) return clearInterval(t); if (mode === 'up') { up++; draw(); return; } left--; draw();
        if (left <= 0) { stop('หมดเวลา!'); beep(); $('#overS').textContent = $('#tmT').value.trim() || ('ครบ ' + fmt(total)); $('#over').hidden = false; } }, 1000); draw(); };
    $('#rs').onclick = () => { stop(); left = total; up = 0; laps = []; $('#over').hidden = true; draw(); label('พร้อมเริ่ม'); };
    $('#overX').onclick = () => { $('#over').hidden = true; };
    $$('[data-th]').forEach(b => b.onclick = () => { $$('[data-th]').forEach(x => x.classList.toggle('on', x === b)); $('#tc').dataset.theme = b.dataset.th; localStorage.setItem('spu-sc-timer-theme', b.dataset.th); });
    $('#tmFs').onclick = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else $('#tc').requestFullscreen?.().catch(() => toast('เบราว์เซอร์นี้ไม่รองรับโหมดเต็มจอ', 'err')); };
    $('#lpCopy').onclick = () => copyText(($('#tmT').value.trim() || 'บันทึกเวลา') + '\n' + laps.map((l, k) => `${k + 1}. ${fmt(l.at)} (+${fmt(l.d)})`).join('\n'));
    $('#lpXp').onclick = () => exportRows(`บันทึกเวลา-${fileDay()}`, [['ครั้งที่', 'เวลาที่ผ่านไป', 'ห่างจากครั้งก่อน', 'เวลาที่จด', 'กิจกรรม'], ...laps.map((l, k) => [k + 1, fmt(l.at), fmt(l.d), l.clock, $('#tmT').value.trim()])]);
    const key = (e) => { if (!document.body.contains($('#face'))) return document.removeEventListener('keydown', key); if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase(); if (k === ' ') { e.preventDefault(); $('#ss').click(); } else if (k === 'r') $('#rs').click(); else if (k === 'l') $('#lap').click(); else if (k === 'f') $('#tmFs').click(); };
    document.addEventListener('keydown', key);
    draw();
  }, { nav: '/tools', crumbs: cr('นาฬิกาจับเวลา') });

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
  window.SC.quizRoom = (root, f) => quizRoom(root, f);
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
      <section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>ผู้ทำแบบทดสอบ</th><th>เหตุผิดปกติ</th><th>ส่งเมื่อ</th><th class="num">คะแนน</th><th class="num">จัดการ</th></tr></thead><tbody>${R.map((r, i) => `<tr><td>${esc(r.name || r.sid || 'ไม่ระบุชื่อ')}${r.sid && r.name && r.sid !== r.name ? ` <span class="small mono muted-text">${esc(r.sid)}</span>` : ''}</td><td>${(r.flags || []).length ? r.flags.map(x => `<span class="badge b-warn">${esc(x)}</span>`).join(' ') : '<span class="muted-text">–</span>'}</td><td class="small mono">${fmtDT(r.at)}</td><td class="num mono"><b>${sc[i].s}</b>/${tot}</td><td class="actions-cell"><button class="btn btn-ghost btn-sm" data-v="${i}">ดูคำตอบ</button><button class="btn btn-ghost btn-sm" data-r="${i}">ให้สอบใหม่</button></td></tr>`).join('') || '<tr><td colspan="5" class="empty">ยังไม่มีผู้ส่งคำตอบ</td></tr>'}</tbody></table></div></section>` + window.SC.itemAnalysis(f.questions.filter(x => x.type !== 'section').map(x => ({ ...x, type: x.type === 'dropdown' ? 'single' : ['single', 'multi', 'tf', 'short'].includes(x.type) ? x.type : 'short', points: +x.points || 0 })).filter(x => x.points > 0), R.map(r => r.answers || {}));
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
      const mk = (quiz) => { const f = { id: uid('f'), title: quiz ? 'แบบทดสอบใหม่' : 'แบบสำรวจใหม่', quiz, open: false, questions: [], ...(quiz ? { status: 'draft', timing: 'none', minutes: 30, reveal: 'score', eqPoints: true } : {}), responses: [] }; D().forms.unshift(f); save(); go('/forms/' + f.id); };
      $('#ns').onclick = () => mk(false);
      $$('[data-qr]').forEach(b => b.onclick = () => { const f = D().forms.find(x => x.id === b.dataset.qr); qrModal(f.title, f.quiz ? 'แบบทดสอบ' : 'แบบสำรวจ', '#/f/' + f.id); });
      $$('[data-cp]').forEach(b => b.onclick = () => { const f = D().forms.find(x => x.id === b.dataset.cp); const c = JSON.parse(JSON.stringify(f)); c.id = uid('f'); c.title += ' (สำเนา)'; c.responses = []; c.open = false; D().forms.unshift(c); save(); draw(); toast('คัดลอกฟอร์มแล้ว'); });
      $$('[data-d]').forEach(b => b.onclick = async () => { const f = D().forms.find(x => x.id === b.dataset.d); if (await confirmBox('ลบฟอร์ม', `ลบ “${esc(f.title)}” และคำตอบ ${f.responses.length} รายการ`, 'ลบ')) { D().forms = D().forms.filter(x => x !== f); save(); draw(); } }); };
    draw();
  }, { nav: '/forms', crumbs: () => '<b>แบบฟอร์มสำรวจ</b>' });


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
