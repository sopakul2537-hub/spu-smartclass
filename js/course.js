/* หน้าในรายวิชา: ภาพรวม นักศึกษา แผน งาน คะแนน สื่อ ประกาศ เช็กชื่อ รายงาน ตั้งค่า */
(function () {
  const { ic, $, $$, esc, fmtDate, fmtTime, fmtDT, today, uid, nowLocal, toast, modal, confirmBox, qrModal, exportRows, parseCSV,
    D, student, course, sname, courseStudents, courseAssign, groupOf, gradeOf, courseResult, me, route, go, render, pageHead, save } = window.SC;

  const TABS = [['overview', 'home', 'ภาพรวม'], ['students', 'users', 'นักศึกษา'], ['plan', 'calendar', 'แผนการสอน'], ['assignments', 'clipboard', 'งานและการประเมิน'], ['scores', 'star', 'คะแนน'], ['materials', 'folder', 'สื่อการสอน'], ['announcements', 'megaphone', 'ประกาศ'], ['attendance', 'checkCircle', 'เช็กชื่อ'], ['reports', 'chart', 'รายงาน'], ['settings', 'settings', 'ตั้งค่า']];
  const TAB_GROUPS = [['g-home', 'home', 'ภาพรวม', ['overview', 'reports']], ['g-people', 'users', 'ผู้เรียน', ['students', 'attendance']], ['g-teach', 'calendar', 'การสอน', ['plan', 'materials', 'announcements']], ['g-assess', 'star', 'งานและคะแนน', ['assignments', 'exams', 'scores']], ['g-set', 'settings', 'ตั้งค่า', ['settings']]];
  const STATUS = { present: ['มาเรียน', 'b-ok'], late: ['มาสาย', 'b-warn'], leave: ['ลา', 'b-blue'], absent: ['ขาด', 'b-bad'] };
  const REASONS = ['ลาป่วย', 'ลากิจ', 'อุปกรณ์มีปัญหา', 'สแกนไม่ทันเวลา', 'เข้าร่วมกิจกรรมมหาวิทยาลัย', 'อื่น ๆ'];

  function canAccess(cid) { const u = me(); const c = course(cid); return c && (u.role === 'admin' || D().staff.find(s => s.id === u.id)?.courses.includes(cid)); }

  function courseHeader(c, tab) {
    const others = D().courses.filter(x => canAccess(x.id));
    window.SC.setTitle(`${esc(c.code)} ${esc(c.name)}`, '/courses');
    window.SC.setActions(`<div class="course-ctx"><select class="input" id="ctxSwitch" aria-label="เปลี่ยนรายวิชา">${others.map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.code)} กลุ่ม ${esc(x.section)}</option>`).join('')}</select><button class="btn btn-primary" id="quickCheckin">${ic('qr')}เช็กชื่อ</button></div>`);
    const byKey = Object.fromEntries(TABS.map(t => [t[0], t])); const used = new Set(TAB_GROUPS.flatMap(g => g[3]));
    const groups = [...TAB_GROUPS.map(g => [g[0], g[1], g[2], g[3].filter(k => byKey[k])]), ...TABS.filter(t => !used.has(t[0])).map(t => [t[0], t[1], t[2], [t[0]]])].filter(g => g[3].length);
    const cur = groups.find(g => g[3].includes(tab)) || groups[0];
    try { sessionStorage.setItem('spu-sc-tabg-' + cur[0], tab); } catch (e) { }
    const last = (g) => { const k = sessionStorage.getItem('spu-sc-tabg-' + g[0]); return g[3].includes(k) ? k : g[3][0]; };
    const sub = cur[3].length > 1 ? `<nav class="subtabs" aria-label="เมนูย่อย ${cur[2]}">${cur[3].map(k => `<a href="#/course/${c.id}/${k}" class="${tab === k ? 'active' : ''}" ${tab === k ? 'aria-current="page"' : ''}>${ic(byKey[k][1])}${byKey[k][2]}</a>`).join('')}</nav>` : '';
    return `    <nav class="tabs tab-groups" aria-label="เมนูรายวิชา">${groups.map(g => `<a href="#/course/${c.id}/${last(g)}" class="${g === cur ? 'active' : ''}" ${g === cur ? 'aria-current="true"' : ''} title="${g[3].map(k => byKey[k][2]).join(' · ')}">${ic(g[1])}<span>${g[2]}</span>${g[3].length > 1 ? `<small class="tg-n">${g[3].length}</small>` : ''}</a>`).join('')}</nav>${sub}<div id="tabBody"></div>`;
  }

  function coursePage(v, { id, tab = 'overview' }, q) {
    const c = course(id);
    if (!c || !canAccess(id)) { v.innerHTML = `<div class="card empty">${ic('lock')}<h3>ไม่มีสิทธิ์เข้าถึงรายวิชานี้</h3><p class="mt-s">ระบบแสดงเฉพาะรายวิชาที่ได้รับมอบหมาย</p><a class="btn btn-primary mt" href="#/courses">กลับไปรายวิชาของฉัน</a></div>`; return; }
    v.innerHTML = courseHeader(c, tab);
    $('#ctxSwitch').onchange = (e) => go(`/course/${e.target.value}/${tab}`);
    $('#quickCheckin').onclick = () => go(`/course/${id}/attendance?new=1`);
    const body = $('#tabBody');
    (TAB_FN[tab] || TAB_FN.overview)(body, c, q);
  }
  const crumbsFor = (p) => { const c = course(p.id); return c ? `<a href="#/courses">รายวิชา</a> <span>/</span> <b>${esc(c.code)} ${esc(c.name)}</b>` : ''; };
  route('/course/:id', coursePage, { nav: '/courses', crumbs: crumbsFor });
  route('/course/:id/:tab', coursePage, { nav: '/courses', crumbs: crumbsFor });

  /* ---------------- Overview ---------------- */
  function overview(b, c) {
    const studs = courseStudents(c.id); const as = courseAssign(c.id); const res = courseResult(c.id);
    const rounds = D().rounds.filter(r => r.courseId === c.id);
    const attRate = rounds.length ? Math.round(rounds.reduce((s, r) => s + Object.values(r.records).filter(x => x.status === 'present' || x.status === 'late').length, 0) / (rounds.length * studs.length) * 100) : 0;
    const complete = res.filter(r => r.complete).length;
    const nextW = D().plan[c.id].find(p => p.date >= today()) || D().plan[c.id].at(-1);
    b.innerHTML = `<div class="grid g4 stats">
      ${stat('users', 'นักศึกษา', studs.length, `${D().groups[c.id].length} กลุ่มงาน`)}
      ${stat('clipboard', 'งานและการประเมิน', as.length, `น้ำหนักรวม ${as.reduce((s, a) => s + a.weight, 0)}%`)}
      ${stat('checkCircle', 'อัตราเข้าเรียน', attRate + '%', `${rounds.length} รอบเช็กชื่อ`, attRate)}
      ${stat('star', 'ผู้มีคะแนนครบ', `${complete}<small>/${studs.length}</small>`, 'พร้อมสรุปเกรด', studs.length ? complete / studs.length * 100 : 0)}
    </div>
    <div class="grid g3 mt">
      <section class="card span2"><div class="card-head">${ic('clipboard')}<h3>สถานะงานและคะแนน</h3><a class="btn btn-soft btn-sm" href="#/course/${c.id}/scores">${ic('star')}ลงคะแนน</a></div><div class="table-wrap"><table class="tbl"><thead><tr><th>งาน</th><th>ประเภท</th><th>กำหนดส่ง</th><th class="num">ส่งแล้ว</th><th>ความครบคะแนน</th></tr></thead><tbody>${as.map(a => { const sub = Object.keys(D().subs[a.id] || {}).length; const sc = Object.values(D().scores[a.id] || {}).filter(x => x != null).length; const p = Math.round(sc / studs.length * 100); return `<tr><td><a href="#/course/${c.id}/scores?a=${a.id}">${esc(a.title)}</a></td><td>${a.type === 'group' ? '<span class="badge b-blue">กลุ่ม</span>' : '<span class="badge b-grey">เดี่ยว</span>'}</td><td>${fmtDate(a.due)}</td><td class="num mono">${a.submitMode === 'none' ? '–' : sub}</td><td style="min-width:140px"><div class="flex"><div class="progress grow"><i style="width:${p}%"></i></div><span class="small mono">${p}%</span></div></td></tr>`; }).join('')}</tbody></table></div></section>
      <section class="card"><div class="card-head">${ic('calendar')}<h3>สัปดาห์ถัดไป</h3></div><div class="card-pad">${nextW ? `<div class="eyebrow small" style="color:var(--blue-500)">สัปดาห์ที่ ${nextW.week} · ${fmtDate(nextW.date)}</div><h3 class="mt-s">${esc(nextW.topic)}</h3><p class="small muted-text mt-s">${esc([nextW.activity, nextW.media].filter(Boolean).join(' · '))}</p><div class="row mt"><a class="btn btn-soft btn-sm" href="#/course/${c.id}/plan">แผนการสอน</a><a class="btn btn-ghost btn-sm" href="#/course/${c.id}/attendance?new=1&w=${nextW.week}">${ic('qr')}สร้างรอบเช็กชื่อ</a></div>` : `<p class="small muted-text">ยังไม่มีแผนการสอน เพิ่มหัวข้อรายสัปดาห์หรือนำเข้าจากไฟล์ได้</p><div class="row mt"><a class="btn btn-soft btn-sm" href="#/course/${c.id}/plan">${ic('plus')}เพิ่มแผนการสอน</a></div>`}</div>
      <div class="card-head" style="border-top:1px solid var(--line-soft)">${ic('megaphone')}<h3>ประกาศล่าสุด</h3></div><ul class="list">${D().announcements[c.id].slice(0, 2).map(n => `<li>${window.SC.dateChip(n.date)}<div class="grow"><div class="t">${esc(n.title)}</div>${(n.files || []).length ? `<div class="s">${ic('paperclip')}แนบ ${n.files.length} รายการ</div>` : ''}</div></li>`).join('')}</ul></section>
    </div>`;
  }
  const stat = (i, l, v, h, p) => `<div class="card stat"><div class="stat-top"><div class="label">${l}</div><span class="icon-chip">${ic(i)}</span></div><div class="value">${v}</div>${p != null ? `<div class="meter" role="img" aria-label="${Math.round(p)}%"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>` : ''}<div class="hint">${h}</div></div>`;

  /* ---------------- Students ---------------- */
  function studentsTab(b, c, q) {
    let mode = q.view === 'group' ? 'group' : 'individual'; let sortKey = 'id', dir = 1, term = '';
    b.innerHTML = `<section class="card"><div class="toolbar"><div class="seg" role="tablist"><button data-m="individual">รายคน</button><button data-m="group">รายกลุ่ม</button></div><label class="search">${ic('search')}<input id="sq" placeholder="ค้นหารหัสหรือชื่อ"></label><div class="grow"></div><button class="btn btn-ghost btn-sm" id="exp">${ic('download')}ส่งออก Excel</button><button class="btn btn-soft btn-sm" id="regroup">${ic('shuffle')}จัดกลุ่ม</button><button class="btn btn-ghost btn-sm danger-ghost" id="clear" title="ล้างรายชื่อนักศึกษาทั้งหมด">${ic('trash')}ล้างรายชื่อ</button><button class="btn btn-primary btn-sm" id="imp">${ic('upload')}นำเข้ารายชื่อ</button></div><div id="sbody"></div></section>`;
    const draw = () => {
      $$('.seg button', b).forEach(x => x.classList.toggle('on', x.dataset.m === mode));
      const studs = courseStudents(c.id).filter(s => (s.id + s.name).toLowerCase().includes(term));
      if (mode === 'individual') {
        studs.sort((a, z) => (sortKey === 'group' ? (groupOf(c.id, a.id)?.name || '').localeCompare(groupOf(c.id, z.id)?.name || '', 'th', { numeric: true }) : a[sortKey].localeCompare(z[sortKey], 'th')) * dir);
        const arrow = (k) => sortKey === k ? (dir > 0 ? ' ▲' : ' ▼') : '';
        $('#sbody', b).innerHTML = `<div class="table-wrap"><table class="tbl"><thead><tr><th class="sortable" data-k="id">รหัสนักศึกษา${arrow('id')}</th><th class="sortable" data-k="name">ชื่อ–นามสกุล${arrow('name')}</th><th class="sortable" data-k="group">กลุ่มงาน${arrow('group')}</th><th>อีเมล</th><th>เบอร์โทร</th><th class="num">จัดการ</th></tr></thead><tbody>${studs.map(s => `<tr><td class="mono">${s.id}</td><td>${esc(s.name)}</td><td>${groupOf(c.id, s.id) ? `<span class="badge b-blue">${esc(groupOf(c.id, s.id).name)}</span>` : '<span class="muted-text">–</span>'}</td><td class="muted-text">${esc(s.email)}</td><td class="muted-text mono">${esc(s.phone || '–')}</td><td class="actions-cell"><a class="btn btn-ghost btn-sm" href="#/course/${c.id}/student/${s.id}">ข้อมูล 360°</a><button class="icon-btn" data-edit="${s.id}" title="แก้ไขข้อมูล">${ic('edit')}</button></td></tr>`).join('')}</tbody></table></div><div class="pager"><span class="info">ทั้งหมด ${studs.length} คน</span></div>`;
        $$('th.sortable', b).forEach(th => th.onclick = () => { if (sortKey === th.dataset.k) dir *= -1; else { sortKey = th.dataset.k; dir = 1; } draw(); });
      } else {
        const ids = new Set(studs.map(s => s.id));
        const gs = D().groups[c.id].filter(g => g.members.some(m => ids.has(m)));
        $('#sbody', b).innerHTML = `<div class="grid g3 card-pad">${gs.map(g => `<div class="card group-card"><h4>${ic('users')}${esc(g.name)} <span class="badge b-grey" style="margin-left:auto">${g.members.length} คน</span></h4>${g.members.map(m => `<div class="member"><span class="id">${m}</span><span>${esc(sname(m))}</span></div>`).join('')}</div>`).join('') || '<div class="empty">ไม่พบกลุ่ม</div>'}</div>`;
      }
    };
    $$('.seg button', b).forEach(x => x.onclick = () => { mode = x.dataset.m; draw(); });
    $('#sq', b).oninput = (e) => { term = e.target.value.toLowerCase(); draw(); };
    $('#exp', b).onclick = () => exportRows(`${c.code}-sec${c.section}-students`, [['รหัสนักศึกษา', 'ชื่อ-นามสกุล', 'กลุ่มงาน', 'อีเมล'], ...courseStudents(c.id).map(s => [s.id, s.name, groupOf(c.id, s.id)?.name || '', s.email])], 'xls');
    $('#imp', b).onclick = () => importRoster(c, draw);
    $('#regroup', b).onclick = () => regroup(c, draw);
    $('#clear', b).onclick = () => window.SC.clearRoster(c, draw);
    b.addEventListener('click', (e) => { const x = e.target.closest('[data-edit]'); if (x) window.SC.editStudent(x.dataset.edit, draw); });
    draw();
  }

  function importRoster(c, done) {
    const FIELDS = [['id', 'รหัสนักศึกษา', true], ['prefix', 'คำนำหน้า', false], ['first', 'ชื่อ หรือ ชื่อ-นามสกุล', true], ['last', 'นามสกุล (ถ้าแยกคอลัมน์)', false], ['email', 'อีเมล', false], ['phone', 'เบอร์โทร', false], ['group', 'กลุ่มงาน (ถ้ามี)', false]];
    const ID_RE = /^\d{6,12}$/; const cleanId = (v) => String(v || '').replace(/[\s-]/g, '');
    const L = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    modal({ title: 'นำเข้ารายชื่อนักศึกษา', wide: true, body: `<div class="field"><label for="f">ไฟล์ Excel หรือ CSV</label><input type="file" class="input" id="f" accept=".xlsx,.xls,.csv,.txt"><div class="help">รองรับ .xlsx และ .csv ใช้ไฟล์รายชื่อจากระบบทะเบียนได้เลย ไม่ต้องจัดคอลัมน์ใหม่ (ไฟล์ .xls รุ่นเก่าให้เปิดใน Excel แล้วบันทึกเป็น .xlsx)</div></div><details class="paste-box"><summary>หรือคัดลอกจาก Excel แล้ววางที่นี่</summary><textarea class="input mt-s" id="paste" rows="4" placeholder="เลือกช่วงข้อมูลใน Excel กด Ctrl+C แล้วกด Ctrl+V ที่นี่"></textarea></details><div id="imap"></div><div id="preview"></div>`,
      foot: `<button class="btn btn-ghost" id="tplR">${ic('download')}ดาวน์โหลดแม่แบบ Excel</button><span class="grow"></span><button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok" disabled>นำเข้ารายชื่อ</button>`,
      onMount: (el, close) => {
        $('#tplR', el).onclick = () => window.SC.downloadXLSX('roster-template-' + c.code, [['รหัสนักศึกษา', 'ชื่อ-นามสกุล', 'อีเมล', 'เบอร์โทร'], ['66019001', 'สมชาย ใจดี', '66019001@spumail.net', '0812345678']], 'รายชื่อ');
        let raw = [], hdr = -1, map = {}, rows = [], picked = new Set();
        const grpName = (v) => /^\d+$/.test(v) ? 'กลุ่ม ' + +v : v;
        const width = () => Math.max(0, ...raw.map(r => r.length));
        const head = (i) => hdr >= 0 ? (raw[hdr][i] || '') : '';
        const sample = (i) => (raw.slice(hdr + 1).find(r => r[i]) || [])[i] || '';
        function autoMap() {
          map = {}; const W = width(); const used = new Set(); const take = (k, i) => { if (i >= 0 && map[k] == null) { map[k] = i; used.add(i); } };
          if (hdr >= 0) {
            const H = (i) => head(i).replace(/\s/g, '').toLowerCase();
            const find = (re) => [...Array(W).keys()].find(i => !used.has(i) && re.test(H(i))) ?? -1;
            take('id', find(/รหัส(นักศึกษา|นศ|ประจำตัว)?$|^รหัส|studentid|^id$|^code$/));
            take('prefix', find(/คำนำหน้า|^prefix|^title$/));
            take('email', find(/mail|อีเมล/));
            take('phone', find(/โทร|phone|mobile|^tel/));
            take('group', find(/^(?!.*(กลุ่มเรียน|section|^sec)).*(กลุ่ม|group|team|ทีม)/));
            take('last', find(/^(นามสกุล|สกุล)$|lastname|surname/));
            take('first', find(/ชื่อ|name/));
          }
          const data = raw.slice(hdr + 1, hdr + 31); const share = (i, re) => data.filter(r => re.test(String(r[i] || '').replace(/\s/g, ''))).length / Math.max(1, data.length);
          const best = (re, min) => { let b = -1, bv = min; for (let i = 0; i < W; i++) if (!used.has(i)) { const v = share(i, re); if (v > bv) { bv = v; b = i; } } return b; };
          if (map.id == null) take('id', best(ID_RE, .5));
          if (map.email == null) take('email', best(/@/, .5));
          if (map.phone == null) take('phone', best(/^0\d{8,9}$/, .5));
          if (map.first == null) take('first', best(/[ก-๙a-z]{2,}/i, .5));
          FIELDS.forEach(([k]) => { if (map[k] == null) map[k] = -1; });
        }
        function load(table) {
          raw = table.filter(r => r.some(v => String(v).trim()));
          const firstData = raw.findIndex(r => r.some(v => ID_RE.test(cleanId(v))));
          hdr = firstData > 0 ? firstData - 1 : -1; autoMap(); compute(true); draw();
        }
        function compute(reset) {
          const exist = new Set(D().enroll[c.id]); const seen = new Set(); const g = (r, k) => map[k] >= 0 ? String(r[map[k]] || '').trim() : '';
          rows = raw.slice(hdr + 1).map((r, i) => { const id = cleanId(g(r, 'id')); const name = [g(r, 'prefix'), g(r, 'first'), g(r, 'last')].filter(Boolean).join(' ').replace(/\s+/g, ' ');
            let st = 'ok', msg = 'เพิ่มใหม่';
            if (!ID_RE.test(id)) { st = 'bad'; msg = id ? 'รหัสไม่ถูกต้อง' : 'ไม่มีรหัส'; } else if (!name) { st = 'bad'; msg = 'ไม่มีชื่อ'; } else if (seen.has(id)) { st = 'bad'; msg = 'ซ้ำในไฟล์'; } else if (exist.has(id)) { st = 'warn'; msg = 'มีในรายวิชาแล้ว'; } else if (student(id)) msg = 'เพิ่ม (มีข้อมูลจากวิชาอื่นแล้ว)';
            if (ID_RE.test(id)) seen.add(id); return { i, id, name, email: g(r, 'email') || (ID_RE.test(id) ? id + '@spumail.net' : ''), phone: g(r, 'phone'), group: g(r, 'group'), st, msg }; });
          if (reset) picked = new Set(rows.filter(r => r.st === 'ok').map(r => r.i)); else rows.forEach(r => { if (r.st !== 'ok') picked.delete(r.i); });
        }
        function draw() {
          if (!raw.length) { $('#imap', el).innerHTML = ''; $('#preview', el).innerHTML = '<div class="note warn mt">ไม่พบข้อมูลในไฟล์</div>'; $('#ok', el).disabled = true; return; }
          const W = width(); const opt = (k) => `<option value="-1">— ไม่นำเข้า —</option>` + [...Array(W).keys()].map(i => { const h = head(i), sm = sample(i); return `<option value="${i}" ${map[k] === i ? 'selected' : ''}>${L(i)}${h ? ': ' + esc(h.slice(0, 24)) : ''}${sm ? ` (เช่น ${esc(String(sm).slice(0, 18))})` : ''}</option>`; }).join('');
          $('#imap', el).innerHTML = `<section class="imp-map mt"><div class="imp-map-head"><b>1. เลือกข้อมูลที่จะนำเข้า</b><label class="small">แถวหัวตาราง <select class="input input-sm" id="hdr" style="width:auto"><option value="-1" ${hdr < 0 ? 'selected' : ''}>ไม่มีหัวตาราง</option>${raw.slice(0, 15).map((r, i) => `<option value="${i}" ${hdr === i ? 'selected' : ''}>แถว ${i + 1}: ${esc(r.filter(Boolean).join(' | ').slice(0, 40))}</option>`).join('')}</select></label></div>
            <div class="imp-grid">${FIELDS.map(([k, lb, req]) => `<div class="field"><label for="m_${k}">${lb}${req ? ' <span class="req">*</span>' : ''}</label><select class="input" id="m_${k}" data-m="${k}">${opt(k)}</select></div>`).join('')}</div>
            <div class="help">ระบบเลือกคอลัมน์ให้อัตโนมัติจากหัวตาราง ตรวจและเปลี่ยนได้ ถ้าไม่ระบุอีเมล ระบบใช้ รหัส@spumail.net · ถ้าเลือกคอลัมน์กลุ่มงาน ระบบจะสร้างกลุ่มและจัดนักศึกษาเข้ากลุ่มให้</div></section>`;
          $('#hdr', el).onchange = (e) => { hdr = +e.target.value; autoMap(); compute(true); draw(); };
          $$('[data-m]', el).forEach(s => s.onchange = () => { map[s.dataset.m] = +s.value; compute(true); drawRows(); });
          drawRows();
        }
        function drawRows() {
          const okRows = rows.filter(r => r.st === 'ok'); const n = [...picked].length;
          const cnt = (st) => rows.filter(r => r.st === st).length;
          $('#preview', el).innerHTML = `<section class="mt"><div class="imp-map-head"><b>2. เลือกนักศึกษาที่จะนำเข้า</b><span class="small muted-text">เลือกแล้ว <b id="pn">${n}</b> จาก ${okRows.length} คน${cnt('warn') ? ` · มีในรายวิชาแล้ว ${cnt('warn')}` : ''}${cnt('bad') ? ` · ข้อมูลไม่ครบ ${cnt('bad')}` : ''}</span></div>
            <div class="table-wrap imp-table"><table class="tbl"><thead><tr><th class="chk"><input type="checkbox" id="all" aria-label="เลือกทั้งหมด" ${okRows.length && n === okRows.length ? 'checked' : ''} ${okRows.length ? '' : 'disabled'}></th><th>รหัส</th><th>ชื่อ-นามสกุล</th><th>อีเมล</th><th>เบอร์โทร</th>${map.group >= 0 ? '<th>กลุ่มงาน</th>' : ''}<th>สถานะ</th></tr></thead><tbody>${rows.map(r => `<tr class="${r.st !== 'ok' ? 'muted-row' : ''}"><td class="chk"><input type="checkbox" data-r="${r.i}" ${picked.has(r.i) ? 'checked' : ''} ${r.st !== 'ok' ? 'disabled' : ''} aria-label="เลือก ${esc(r.id)}"></td><td class="mono">${esc(r.id || '–')}</td><td>${esc(r.name || '–')}</td><td class="small">${esc(r.email)}</td><td class="small mono">${esc(r.phone)}</td>${map.group >= 0 ? `<td>${r.group ? `<span class="badge b-blue">${esc(grpName(r.group))}</span>` : '<span class="muted-text small">–</span>'}</td>` : ''}<td><span class="badge b-${r.st === 'ok' ? 'ok' : r.st === 'warn' ? 'grey' : 'bad'}">${r.msg}</span></td></tr>`).join('')}</tbody></table></div></section>`;
          const sync = () => { const k = picked.size; $('#pn', el).textContent = k; $('#ok', el).disabled = !k; $('#ok', el).textContent = k ? `นำเข้า ${k} คน` : 'นำเข้ารายชื่อ'; const a = $('#all', el); a.checked = k && k === okRows.length; a.indeterminate = k > 0 && k < okRows.length; };
          $$('[data-r]', el).forEach(b => b.onchange = () => { b.checked ? picked.add(+b.dataset.r) : picked.delete(+b.dataset.r); sync(); });
          $('#all', el).onchange = (e) => { picked = e.target.checked ? new Set(okRows.map(r => r.i)) : new Set(); $$('[data-r]:not(:disabled)', el).forEach(b => b.checked = e.target.checked); sync(); };
          sync();
        }
        $('#f', el).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; if (f.size > 10 * 1024 * 1024) { toast('ไฟล์เกิน 10 MB', 'err'); return; }
          try { load(await window.SC.readSheet(f)); } catch (err) { $('#imap', el).innerHTML = ''; $('#preview', el).innerHTML = `<div class="note warn mt">${esc(err.message)}</div>`; $('#ok', el).disabled = true; } };
        $('#paste', el).oninput = (e) => load(parseCSV(e.target.value));
        $('#ok', el).onclick = () => { let n = 0, ng = 0; for (const r of rows.filter(r => r.st === 'ok' && picked.has(r.i))) { const s0 = student(r.id); if (!s0) D().students.push({ id: r.id, name: r.name, email: r.email, phone: r.phone || '' }); else if (!s0.phone && r.phone) s0.phone = r.phone; D().enroll[c.id].push(r.id); n++;
            if (r.group) { const gs = (D().groups[c.id] = D().groups[c.id] || []); const nm = grpName(r.group); let g = gs.find(x => x.name === nm || x.name === r.group);
              if (!g) { g = { id: uid(c.id + '-g'), name: nm, members: [] }; gs.push(g); ng++; }
              gs.forEach(x => { x.members = x.members.filter(m => m !== r.id); }); g.members.push(r.id); }
          }
          if (ng) D().groups[c.id].sort((x, y) => x.name.localeCompare(y.name, 'th', { numeric: true }));
          save(); close(); toast(`เพิ่มนักศึกษา ${n} คน${ng ? ` · สร้างกลุ่มงานใหม่ ${ng} กลุ่ม` : ''}`); done(); };
      } });
  }

  function regroup(c, done) {
    modal({ title: 'จัดกลุ่มงานใหม่', body: `<div class="field"><label>จำนวนกลุ่ม</label><input class="input" type="number" id="n" min="1" value="${D().groups[c.id].length}"><div class="help" id="hint"></div></div><div class="note warn">การจัดกลุ่มใหม่ไม่เปลี่ยนคะแนนกลุ่มที่บันทึกไปแล้ว (คะแนนเก็บตามสมาชิก ณ เวลาบันทึก)</div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">สุ่มจัดกลุ่ม</button>`,
      onMount: (el, close) => { const N = D().enroll[c.id].length; const h = () => { const n = +$('#n', el).value || 1; $('#hint', el).textContent = `ประมาณ ${Math.floor(N / n)}–${Math.ceil(N / n)} คนต่อกลุ่ม`; }; $('#n', el).oninput = h; h();
        $('#ok', el).onclick = () => { const n = Math.max(1, +$('#n', el).value || 1); const ids = [...D().enroll[c.id]].sort(() => Math.random() - .5); const gs = Array.from({ length: n }, (_, i) => ({ id: c.id + '-g' + (i + 1), name: 'กลุ่ม ' + (i + 1), members: [] })); ids.forEach((id, i) => gs[i % n].members.push(id)); D().groups[c.id] = gs; save(); close(); toast('จัดกลุ่มใหม่แล้ว'); done(); }; } });
  }

  route('/course/:id/student/:sid', (v, { id, sid }) => {
    const c = course(id); const s = student(sid);
    if (!c || !s || !canAccess(id) || !D().enroll[id].includes(sid)) { v.innerHTML = `<div class="card empty">${ic('lock')}<h3>ไม่พบข้อมูลหรือไม่มีสิทธิ์เข้าถึง</h3></div>`; return; }
    const courses = D().courses.filter(x => D().enroll[x.id].includes(sid));
    const g = groupOf(id, sid); const r = courseResult(id).find(x => x.s.id === sid);
    const att = D().rounds.filter(x => x.courseId === id); const fu = D().followups[sid] || [];
    v.innerHTML = pageHead({ eyebrow: 'Student 360°', title: esc(s.name), sub: `รหัส ${s.id}`, back: `/course/${id}/students` }) + `<div class="layout-360"><div class="col">
      <section class="card card-pad"><div class="flex mb"><div class="avatar" style="width:56px;height:56px;font-size:22px">${esc(s.name[0])}</div><div><h3>${esc(s.name)}</h3><div class="mono muted-text">${s.id}</div></div></div><div class="field"><label>อีเมล</label><div>${esc(s.email)}</div></div><div class="field"><label>โทรศัพท์</label><div>${esc(s.phone || '–')}</div></div><div class="field"><label>กลุ่มเรียน / กลุ่มงาน</label><div>กลุ่ม ${esc(c.section)} · ${esc(g?.name || '–')}</div></div><div class="field"><label>รายวิชาที่ลงทะเบียน</label><div class="chips">${courses.map(x => `<span class="chip">${esc(x.code)}</span>`).join('')}</div></div></section>
      <section class="card"><div class="card-head">${ic('edit')}<h3>บันทึกติดตาม</h3></div><div class="card-pad"><div class="row"><input class="input grow" id="fu" style="min-width:0;flex:1 1 160px" placeholder="เพิ่มบันทึก เช่น โทรติดตามงานแล้ว"><button class="btn btn-primary" id="addFu">บันทึก</button></div><ul class="list mt-s" id="fuList">${fu.map(f => `<li><div class="grow"><div>${esc(f.text)}</div><div class="s">${fmtDT(f.at)} · ${esc(f.by)}</div></div></li>`).join('') || '<li class="muted-text small">ยังไม่มีบันทึก</li>'}</ul></div></section></div><div class="col">
      <section class="card"><div class="card-head">${ic('star')}<h3>คะแนนใน ${esc(c.code)}</h3>${r.complete ? `<span class="badge b-ok">ครบ · เกรด ${r.grade}</span>` : '<span class="badge b-warn">คะแนนยังไม่ครบ</span>'}</div><div class="table-wrap"><table class="tbl"><thead><tr><th>งาน</th><th class="num">คะแนน</th><th class="num">เต็ม</th><th>สถานะส่ง</th></tr></thead><tbody>${courseAssign(id).map(a => { const v2 = D().scores[a.id]?.[sid]; return `<tr><td>${esc(a.title)}</td><td class="num mono">${v2 == null ? '<span class="muted-text">ยังไม่มี</span>' : v2}</td><td class="num mono">${a.max}</td><td>${a.submitMode === 'none' ? '–' : D().subs[a.id]?.[sid] ? '<span class="badge b-ok">ส่งแล้ว</span>' : v2 != null ? '<span class="badge b-blue">มีคะแนน (ไม่ส่งงาน)</span>' : '<span class="badge b-grey">ยังไม่ส่ง</span>'}</td></tr>`; }).join('')}</tbody></table></div>
      <div class="card-head" style="border-top:1px solid var(--line-soft)">${ic('checkCircle')}<h3>การเข้าเรียน</h3></div><div class="card-pad chips">${att.map(x => { const rec = x.records[sid]; const st = STATUS[rec?.status || 'absent']; return `<span class="badge ${st[1]}">สัปดาห์ ${x.week}: ${st[0]}</span>`; }).join('')}</div></section>
</div></div>`;
    $('#addFu').onclick = () => { const t = $('#fu').value.trim(); if (!t) return; (D().followups[sid] = D().followups[sid] || []).unshift({ text: t, at: new Date().toISOString(), by: me().name }); save(); render(); };
  }, { nav: '/courses', crumbs: (p) => `<a href="#/course/${p.id}/students">นักศึกษา</a> <span>/</span> <b>${esc(sname(p.sid))}</b>` });

  /* ---------------- Plan ---------------- */
  function planTab(b, c, q) {
    // จำนวนแถวต่อหน้าปรับตามความสูงจอ ให้ตารางยาวลงมาพอดีพื้นที่ (อย่างน้อย 5 แถว)
    let per = +sessionStorage.getItem('spu-sc-planper') || 8; let page = +(q.p || 1);
    const fit = () => { const tb = b.querySelector('.tbl tbody'); if (!tb || !tb.rows.length || !b.isConnected) return per;
      const rh = tb.rows[0].getBoundingClientRect().height || 60, top = tb.getBoundingClientRect().top + scrollY, ph = (b.querySelector('.pager')?.offsetHeight || 56);
      const n = Math.max(5, Math.floor((innerHeight - top - ph - 28) / rh)), tot = D().plan[c.id].length; return tot - n <= 3 && tot > n ? tot : n; };
    const refit = () => { const n = fit(); if (n !== per) { const first = (page - 1) * per; per = n; page = Math.floor(first / per) + 1; sessionStorage.setItem('spu-sc-planper', per); draw(true); } };
    const sel = new Set();
    let rt; const onRs = () => { if (!b.isConnected) { removeEventListener('resize', onRs); return; } clearTimeout(rt); rt = setTimeout(refit, 150); }; addEventListener('resize', onRs);
    const draw = (noFit) => {
      syncPlanMaterials(c);
      const all = D().plan[c.id]; const pages = Math.ceil(all.length / per) || 1; page = Math.min(page, pages);
      all.forEach(p => { if (/^(สไลด์|slide|powerpoint|presentation)\s*\d*$/i.test((p.topic || '').trim())) p.topic = ''; });
      // หัวข้อว่าง: ใช้ชื่อไฟล์สไลด์ของสัปดาห์นั้นไปก่อน
      { let fx = false; all.forEach(p => { if ((p.topic || '').trim()) return; const f = String(p.media || '').replace(/^สไลด์\s*:\s*/, '').split(/\s*[,;\n]\s*/).find(Boolean); if (f && !/^https?:/i.test(f)) { p.topic = f.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_+/g, ' ').trim(); fx = true; } }); if (fx) save(); }
      [...sel].forEach(id => { if (!all.some(p => p.id === id)) sel.delete(id); });
      const rows = all.slice((page - 1) * per, page * per);
      const roundOf = (w) => D().rounds.filter(r => r.courseId === c.id && r.week === w);
      b.innerHTML = `<section class="card"><div class="toolbar"><h3 class="grow">แผนการสอน ${all.length} สัปดาห์</h3><button class="btn btn-ghost btn-sm" id="planDoc">${ic('file')}ส่งออก Word</button><button class="btn btn-soft btn-sm" id="planDrive" title="คัดลอกไฟล์จากโฟลเดอร์ Google Drive มาวาง แล้วลิงก์ของแต่ละสไลด์จะไปอยู่ในหน้าสื่อการสอน">${ic('link')}ลิงก์สไลด์จาก Drive</button><button class="btn btn-ghost btn-sm" id="impPlan">${ic('upload')}นำเข้าจาก Google Sheets / CSV</button><button class="btn btn-primary btn-sm" id="addW">${ic('plus')}เพิ่มสัปดาห์</button></div>${!all.length && (D().materials[c.id] || []).some(m => !m.planKey) ? `<div class="note" style="margin:12px 18px"><b>มีสื่อการสอน ${(D().materials[c.id] || []).filter(m => !m.planKey).length} รายการที่ยังไม่อยู่ในแผนการสอน</b> (เช่น ลิงก์สไลด์จาก Drive ที่บันทึกไว้) <button class="btn btn-primary btn-sm" id="planFromMats">${ic('plus')}สร้างแผนการสอนจากสื่อเหล่านี้</button><br><span class="small">ระบบจะสร้างสัปดาห์ละ 1 รายการ เรียงตามชื่อไฟล์ ใช้ชื่อไฟล์เป็นหัวข้อ แก้ไขทีหลังได้</span></div>` : ''}<div class="bulk-bar ${sel.size ? 'on' : ''}"><b>${sel.size}</b> สัปดาห์ที่เลือก${sel.size < all.length ? `<button class="btn btn-ghost btn-sm" id="pAll">เลือกทั้งหมด ${all.length} สัปดาห์</button>` : ''}<button class="btn btn-ghost btn-sm" id="pNone">ยกเลิกการเลือก</button><span class="grow"></span><button class="btn btn-soft btn-sm" id="pDrive">${ic('link')}ใส่ลิงก์ Drive ให้สื่อของสัปดาห์ที่เลือก</button><button class="btn btn-ghost btn-sm" id="pDone">ตั้งเป็นสอนแล้ว</button><button class="btn btn-ghost btn-sm" id="pPlan">ตั้งเป็นวางแผน</button><button class="btn btn-danger btn-sm" id="pDel">${ic('trash')}ลบที่เลือก</button></div><div class="table-wrap"><table class="tbl"><thead><tr><th style="width:36px"><input type="checkbox" id="pChk" aria-label="เลือกทั้งหน้า" ${rows.length && rows.every(p => sel.has(p.id)) ? 'checked' : ''}></th><th class="c">สัปดาห์</th><th>วันที่</th><th>หัวข้อ</th><th>กิจกรรม/งานประเมิน</th><th>สื่อ</th><th>เช็กชื่อ</th><th>สถานะ</th><th class="num">จัดการ</th></tr></thead><tbody>${rows.map(p => { const rs = roundOf(p.week); return `<tr><td><input type="checkbox" data-ps="${p.id}" ${sel.has(p.id) ? 'checked' : ''} aria-label="เลือกสัปดาห์ ${p.week}"></td><td class="c mono"><b>${p.week}</b></td><td>${fmtDate(p.date)}</td><td>${esc(p.topic)}</td><td>${esc(p.activity)}</td><td class="muted-text">${mediaCell(c, p)}</td><td>${rs.length ? `<a href="#/course/${c.id}/attendance?r=${rs[0].id}" class="badge b-ok">${rs.length} รอบ</a>` : `<a href="#/course/${c.id}/attendance?new=1&w=${p.week}" class="small">+ สร้างรอบ</a>`}</td><td><span class="badge ${p.status === 'สอนแล้ว' ? 'b-ok' : 'b-grey'}">${p.status}</span></td><td class="actions-cell"><button class="icon-btn" data-e="${p.id}" aria-label="แก้ไข">${ic('edit')}</button><button class="icon-btn" data-d="${p.id}" aria-label="ลบ">${ic('trash')}</button></td></tr>`; }).join('')}</tbody></table></div><div class="pager" ${pages < 2 ? 'hidden' : ''}><span class="info">หน้า ${page} จาก ${pages}</span><button ${page <= 1 ? 'disabled' : ''} data-pg="${page - 1}">‹</button>${Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === page ? 'on' : ''}" data-pg="${i + 1}">${i + 1}</button>`).join('')}<button ${page >= pages ? 'disabled' : ''} data-pg="${page + 1}">›</button></div></section>`;
      $$('[data-pg]', b).forEach(x => x.onclick = () => { page = +x.dataset.pg; draw(); });
      $$('[data-e]', b).forEach(x => x.onclick = () => planForm(c, all.find(p => p.id === x.dataset.e), draw));
      $$('[data-d]', b).forEach(x => x.onclick = async () => { const p = all.find(p => p.id === x.dataset.d); if (await confirmBox('ลบสัปดาห์', `ลบสัปดาห์ที่ ${p.week} “${esc(p.topic)}” ออกจากแผนการสอน รอบเช็กชื่อที่สร้างไว้แล้วยังคงอยู่`, 'ลบ')) { D().plan[c.id] = all.filter(z => z !== p); save(); toast('ลบแล้ว'); draw(); } });
      $$('[data-ps]', b).forEach(x => x.onchange = () => { x.checked ? sel.add(x.dataset.ps) : sel.delete(x.dataset.ps); draw(true); });
      $('#pChk', b).onchange = (e) => { rows.forEach(p => e.target.checked ? sel.add(p.id) : sel.delete(p.id)); draw(true); };
      $('#pAll', b) && ($('#pAll', b).onclick = () => { all.forEach(p => sel.add(p.id)); draw(true); }); $('#pNone', b).onclick = () => { sel.clear(); draw(true); };
      const pick = () => all.filter(p => sel.has(p.id));
      $('#pDone', b).onclick = () => { pick().forEach(p => p.status = 'สอนแล้ว'); save(); toast(`ตั้ง ${sel.size} สัปดาห์เป็นสอนแล้ว`); draw(true); };
      $('#pPlan', b).onclick = () => { pick().forEach(p => p.status = 'วางแผน'); save(); toast(`ตั้ง ${sel.size} สัปดาห์เป็นวางแผน`); draw(true); };
      $('#pDel', b).onclick = async () => { const n = sel.size; if (await confirmBox('ลบหลายสัปดาห์', `ลบ ${n} สัปดาห์ที่เลือกออกจากแผนการสอน รอบเช็กชื่อที่สร้างไว้แล้วยังคงอยู่ การลบนี้ย้อนกลับไม่ได้`, `ลบ ${n} สัปดาห์`)) { D().plan[c.id] = all.filter(p => !sel.has(p.id)); sel.clear(); save(); toast(`ลบ ${n} สัปดาห์แล้ว`); draw(); } };
      $('#pDrive', b).onclick = () => { const ids = new Set(pick().map(p => p.id)); const only = (D().materials[c.id] || []).filter(m => m.planKey && ids.has(m.planKey.split('|')[0])).map(m => m.id); if (!only.length) { toast('สัปดาห์ที่เลือกยังไม่มีรายการสื่อ ใส่ชื่อไฟล์ในช่องสื่อก่อน'); return; } window.SC.driveLinks(c, { only }, () => draw(true)); };
      $('#planDrive', b).onclick = () => window.SC.driveLinks(c, { fromPlan: true }, () => draw());
      $('#impPlan', b).onclick = () => window.SC.importPlan?.(c, draw);
      $('#planFromMats', b) && ($('#planFromMats', b).onclick = () => { const n = window.SC.planFromMaterials(c); toast(`สร้างแผนการสอน ${n} สัปดาห์แล้ว`); draw(); }); $('#planDoc', b).onclick = () => window.SC.planDoc?.(c);
      $('#addW', b).onclick = () => planForm(c, null, () => { page = Math.ceil(D().plan[c.id].length / per); draw(); });
      if (!noFit) requestAnimationFrame(refit);
    };
    draw();
  }
  function planForm(c, p, done) {
    const all = D().plan[c.id]; const isNew = !p; p = p || { id: uid('w'), week: (all.at(-1)?.week || 0) + 1, date: today(), topic: '', activity: '', media: '', status: 'วางแผน' };
    modal({ title: isNew ? 'เพิ่มสัปดาห์' : 'แก้ไขสัปดาห์ที่ ' + p.week, body: `<div class="row-2"><div class="field"><label>สัปดาห์ที่</label><input class="input" type="number" id="w" value="${p.week}"></div><div class="field"><label>วันที่</label><input class="input" type="date" id="d" value="${p.date}"></div></div><div class="field"><label>หัวข้อ</label><input class="input" id="t" value="${esc(p.topic)}"></div><div class="field"><label>กิจกรรม/งานประเมิน</label><input class="input" id="a" value="${esc(p.activity)}"></div><div class="row-2"><div class="field"><label>สื่อ</label><input class="input" id="m" value="${esc(p.media)}"></div><div class="field"><label>สถานะ</label><select class="input" id="s"><option ${p.status === 'วางแผน' ? 'selected' : ''}>วางแผน</option><option ${p.status === 'สอนแล้ว' ? 'selected' : ''}>สอนแล้ว</option></select></div></div><div class="error-text" id="err"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก</button>`,
      onMount: (el, close) => $('#ok', el).onclick = () => { const t = $('#t', el).value.trim(); if (!t) { $('#err', el).textContent = 'กรุณากรอกหัวข้อ'; return; } Object.assign(p, { week: +$('#w', el).value, date: $('#d', el).value, topic: t, activity: $('#a', el).value, media: $('#m', el).value, status: $('#s', el).value }); if (isNew) all.push(p); all.sort((a, z) => a.week - z.week); save(); close(); toast('บันทึกแล้ว'); done(); } });
  }

  /* ---------------- Assignments ---------------- */
  function assignTab(b, c) {
    const draw = () => {
      const as = courseAssign(c.id); const n = D().enroll[c.id].length;
      b.innerHTML = `<section class="card"><div class="toolbar"><h3 class="grow">งานและการประเมิน</h3><button class="btn btn-soft btn-sm" id="impA" title="วางรายการงานที่คัดลอกมา หรืออัปโหลดไฟล์แผนชิ้นงาน">${ic('upload')}วาง / นำเข้ารายการงาน</button><button class="btn btn-ghost btn-sm" id="copyA">${ic('copy')}คัดลอกจากวิชา/กลุ่มอื่น</button><button class="btn btn-ghost btn-sm" id="arcA">${ic('folder')}รายการเก็บถาวร (${courseAssign(c.id, true).filter(x => x.archived).length})</button><button class="btn btn-ghost btn-sm" id="qrAll">${ic('qr')}QR เปิดหัวข้อทั้งหมด</button><button class="btn btn-primary btn-sm" id="addA">${ic('plus')}สร้างงาน</button></div><div class="table-wrap"><table class="tbl" id="atbl"><thead><tr><th style="width:36px"></th><th>หัวข้อ</th><th>ประเภท</th><th>รูปแบบส่ง</th><th class="num">คะแนนเต็ม</th><th class="num">น้ำหนัก</th><th>กำหนดส่ง</th><th class="num">ส่งแล้ว</th><th class="num">จัดการ</th></tr></thead><tbody>${as.map(a => `<tr draggable="true" data-id="${a.id}"><td class="drag-handle" title="ลากเพื่อเปลี่ยนลำดับ">${ic('grip')}</td><td><b style="font-weight:500">${esc(a.title)}</b>${a.needsInfo && a.needsInfo.length ? ` <span class="badge b-warn tiny-badge" title="ยังไม่ได้ระบุ: ${esc(a.needsInfo.join(', '))}">รอเติมรายละเอียด</span>` : ''}</td><td>${a.type === 'group' ? '<span class="badge b-blue">งานกลุ่ม</span>' : '<span class="badge b-grey">งานเดี่ยว</span>'}</td><td>${{ link: 'ลิงก์', file: 'ไฟล์', none: 'ไม่ต้องส่ง' }[a.submitMode]}</td><td class="num mono">${a.max}</td><td class="num mono">${a.weight}%</td><td>${fmtDate(a.due)}</td><td class="num mono">${a.submitMode === 'none' ? '–' : Object.keys(D().subs[a.id] || {}).length + '/' + n}</td><td class="actions-cell">${a.submitMode !== 'none' ? `<button class="icon-btn" data-qr="${a.id}" title="QR ส่งงาน">${ic('qr')}</button>` : '<span class="icon-btn icon-ph" aria-hidden="true"></span>'}<a class="icon-btn" href="#/course/${c.id}/scores?a=${a.id}" title="ลงคะแนน">${ic('star')}</a><button class="icon-btn" data-e="${a.id}" title="แก้ไข">${ic('edit')}</button><button class="icon-btn" data-arc="${a.id}" title="เก็บถาวร">${ic('folder')}</button><button class="icon-btn" data-d="${a.id}" title="ลบ">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div><div class="pager"><span class="info">ลากแถวเพื่อเปลี่ยนลำดับ · น้ำหนักรวม ${as.reduce((s, a) => s + a.weight, 0)}%</span></div></section>`;
      $('#addA', b).onclick = () => assignForm(c, null, draw);
      $('#impA', b).onclick = () => window.SC.importAssign(c, draw);
      $('#copyA', b).onclick = () => window.SC.copyAssign(c, draw); $('#arcA', b).onclick = () => window.SC.archiveList(c, draw);
      $$('[data-arc]', b).forEach(x => x.onclick = () => { const a = as.find(a => a.id === x.dataset.arc); a.archived = true; save(); draw(); toast('ย้าย “' + a.title + '” ไปรายการเก็บถาวร (ไม่นับในคะแนนและรายงาน)'); });
      $('#qrAll', b).onclick = () => qrModal('เปิดหัวข้อทั้งหมด', `${c.code} กลุ่ม ${c.section}`, `#/s/${c.id}`);
      $$('[data-qr]', b).forEach(x => x.onclick = () => { const a = as.find(a => a.id === x.dataset.qr); qrModal(a.title, `${c.code} กลุ่ม ${c.section} · ส่งภายใน ${fmtDate(a.due)}`, `#/s/${c.id}/${a.id}`); });
      $$('[data-e]', b).forEach(x => x.onclick = () => assignForm(c, as.find(a => a.id === x.dataset.e), draw));
      $$('[data-d]', b).forEach(x => x.onclick = async () => { const a = as.find(a => a.id === x.dataset.d); const ns = Object.keys(D().subs[a.id] || {}).length; const nc = Object.values(D().scores[a.id] || {}).filter(v => v != null).length;
        if (await confirmBox('ลบหัวข้อประเมิน', `การลบ “${esc(a.title)}” เป็นการลบจริง และจะลบข้อมูลที่เกี่ยวข้องด้วย:<br><br>• งานที่ส่งแล้ว <b>${ns}</b> รายการ<br>• คะแนนที่บันทึก <b>${nc}</b> รายการ<br>• รายงานเกรดจะคำนวณใหม่<br><br>ต้องการลบหรือไม่`, 'ลบถาวร')) { D().assignments = D().assignments.filter(z => z !== a); delete D().subs[a.id]; delete D().scores[a.id]; delete D().notes[a.id]; save(); toast('ลบหัวข้อแล้ว'); draw(); } });
      // drag & drop
      let dragId = null;
      $$('#atbl tbody tr', b).forEach(tr => {
        tr.addEventListener('dragstart', () => { dragId = tr.dataset.id; tr.classList.add('dragging'); });
        tr.addEventListener('dragend', () => tr.classList.remove('dragging'));
        tr.addEventListener('dragover', (e) => { e.preventDefault(); tr.classList.add('drag-over'); });
        tr.addEventListener('dragleave', () => tr.classList.remove('drag-over'));
        tr.addEventListener('drop', (e) => { e.preventDefault(); tr.classList.remove('drag-over'); if (!dragId || dragId === tr.dataset.id) return; const list = courseAssign(c.id); const from = list.findIndex(a => a.id === dragId); const [m] = list.splice(from, 1); list.splice(list.findIndex(a => a.id === tr.dataset.id), 0, m); list.forEach((a, i) => a.order = i); save(); draw(); toast('เปลี่ยนลำดับแล้ว'); });
      });
    };
    draw();
  }
  function assignForm(c, a, done) {
    const isNew = !a; a = a || { id: uid('a'), courseId: c.id, order: courseAssign(c.id).length, title: '', type: 'individual', max: 10, weight: 10, submitMode: 'link', due: today(), desc: '', allowResubmit: true };
    modal({ title: isNew ? 'สร้างงานและการประเมิน' : 'แก้ไขงาน', wide: true, body: `<div class="field"><label>ชื่อหัวข้อ</label><input class="input" id="t" value="${esc(a.title)}"></div><div class="row-2"><div class="field"><label>ประเภท</label><select class="input" id="ty"><option value="individual" ${a.type === 'individual' ? 'selected' : ''}>งานเดี่ยว</option><option value="group" ${a.type === 'group' ? 'selected' : ''}>งานกลุ่ม</option></select></div><div class="field"><label>รูปแบบการส่ง</label><select class="input" id="sm"><option value="link" ${a.submitMode === 'link' ? 'selected' : ''}>ส่งลิงก์</option><option value="file" ${a.submitMode === 'file' ? 'selected' : ''}>อัปโหลดไฟล์</option><option value="none" ${a.submitMode === 'none' ? 'selected' : ''}>ไม่ต้องส่ง (เช่น สอบ)</option></select></div></div><div class="row-2"><div class="field"><label>คะแนนเต็ม</label><input class="input" type="number" id="mx" min="0" value="${a.max}"></div><div class="field"><label>น้ำหนัก (%)</label><input class="input" type="number" id="wt" min="0" value="${a.weight}"></div></div><div class="row-2"><div class="field"><label>กำหนดส่ง</label><input class="input" type="date" id="du" value="${a.due}"></div><div class="field"><label>การส่งซ้ำ</label><select class="input" id="rs"><option value="1" ${a.allowResubmit ? 'selected' : ''}>ส่งซ้ำได้ก่อนกำหนด (เก็บฉบับล่าสุด)</option><option value="0" ${!a.allowResubmit ? 'selected' : ''}>ส่งได้ครั้งเดียว</option></select></div></div><div class="field"><label>โจทย์/คำอธิบาย</label><textarea class="input" id="de">${esc(a.desc)}</textarea></div><div class="field"><label>ไฟล์แนบและลิงก์ประกอบ (นักศึกษาเห็นในหน้ารายละเอียดงาน)</label><div id="atl" class="chips mb"></div><div class="row"><input class="input grow" id="atn" placeholder="ชื่อไฟล์หรือคำอธิบาย"><input class="input grow" id="atu" placeholder="https:// (เว้นว่างได้)"><button type="button" class="btn btn-soft" id="atAdd">${ic('plus')}เพิ่ม</button></div><div class="field mt-s" style="margin-bottom:0"><input class="input" type="file" id="atf" multiple accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"><div class="help">ต้นแบบเก็บเฉพาะชื่อไฟล์ ระบบจริงจะอัปโหลดไฟล์ขึ้น Server</div></div></div><div class="error-text" id="err"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก</button>`,
      onMount: (el, close) => { const files = JSON.parse(JSON.stringify(a.files || []));
        const drawF = () => { $('#atl', el).innerHTML = files.map((f, i) => `<span class="chip flex">${ic(f.url && f.url !== '#' ? 'link' : 'file')}${esc(f.name)}<button type="button" class="icon-btn" style="width:22px;height:22px" data-rf="${i}" aria-label="ลบไฟล์แนบ">${ic('x')}</button></span>`).join('') || '<span class="small muted-text">ยังไม่มีไฟล์แนบ</span>'; $$('[data-rf]', el).forEach(x => x.onclick = () => { files.splice(+x.dataset.rf, 1); drawF(); }); };
        drawF(); $('#atAdd', el).onclick = () => { const n = $('#atn', el).value.trim(), u = $('#atu', el).value.trim(); if (!n) return; if (u && !/^https?:\/\//.test(u)) { toast('ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://', 'err'); return; } files.push({ name: n, url: u || '#' }); $('#atn', el).value = $('#atu', el).value = ''; drawF(); };
        $('#atf', el).onchange = (e) => { [...e.target.files].forEach(f => files.push({ name: f.name, url: '#', size: f.size })); e.target.value = ''; drawF(); };
        $('#ok', el).onclick = () => { const t = $('#t', el).value.trim(); const mx = +$('#mx', el).value; if (!t) { $('#err', el).textContent = 'กรุณากรอกชื่อหัวข้อ'; return; } if (!(mx > 0)) { $('#err', el).textContent = 'คะแนนเต็มต้องมากกว่า 0'; return; }
        Object.assign(a, { title: t, type: $('#ty', el).value, submitMode: $('#sm', el).value, max: mx, weight: +$('#wt', el).value || 0, due: $('#du', el).value, allowResubmit: $('#rs', el).value === '1', desc: $('#de', el).value, files }); delete a.needsInfo;
        if (isNew) { D().assignments.push(a); D().subs[a.id] = {}; D().scores[a.id] = {}; D().notes[a.id] = {}; } save(); close(); toast('บันทึกงานแล้ว'); done(); }; } });
  }

  /* ---------------- Scores ---------------- */
  function scoresTab(b, c, q) {
    const as = courseAssign(c.id); if (!as.length) { b.innerHTML = `<div class="card empty">${ic('clipboard')}<p>ยังไม่มีงาน</p><a class="btn btn-primary mt-s" href="#/course/${c.id}/assignments">สร้างงาน</a></div>`; return; }
    if (q.view === 'multi' || (!q.a && q.view !== 'one' && localStorage.getItem('spu-sc-scoreview') === 'multi')) return scoresMulti(b, c, as);
    let aid = as.find(a => a.id === q.a)?.id || as[0].id; let filter = 'all'; let term = ''; let pending = {}; let gsel = 'all'; let byGroup = localStorage.getItem('spu-sc-scoregroup') === '1';
    const draw = () => {
      const a = as.find(x => x.id === aid); const sc = D().scores[aid] = D().scores[aid] || {}; const sub = D().subs[aid] = D().subs[aid] || {}; const nt = D().notes[aid] = D().notes[aid] || {};
      let studs = courseStudents(c.id).filter(s => (s.id + s.name).toLowerCase().includes(term));
      const statusOf = (sid) => a.submitMode === 'none' ? (sc[sid] != null ? 'graded' : 'na') : sub[sid] ? 'sent' : sc[sid] != null ? 'graded-nosub' : 'none';
      if (filter === 'missing') studs = studs.filter(s => sc[s.id] == null); if (filter === 'pending') studs = studs.filter(s => sub[s.id] && sc[s.id] == null); if (filter === 'nogroup') studs = studs.filter(s => !groupOf(c.id, s.id));
      const groups = (D().groups[c.id] || []); const gOf = (sid) => groups.find(g => g.members.includes(sid));
      if (gsel === 'none') studs = studs.filter(s => !gOf(s.id)); else if (gsel !== 'all') studs = studs.filter(s => gOf(s.id)?.id === gsel);
      const nPend = Object.keys(pending).length; if (nPend) document.body.dataset.dirty = '1'; else delete document.body.dataset.dirty; const shown = (sid) => sid in pending ? pending[sid] : sc[sid];
      const filled = Object.values(sc).filter(v => v != null).length; const N = D().enroll[c.id].length;
      const badge = { sent: '<span class="badge b-ok"><i class="dot"></i>ส่งแล้ว</span>', none: '<span class="badge b-grey"><i class="dot"></i>ยังไม่ส่ง</span>', 'graded-nosub': '<span class="badge b-blue"><i class="dot"></i>มีคะแนน (ไม่ส่งงาน)</span>', graded: '<span class="badge b-ok">มีคะแนน</span>', na: '<span class="badge b-grey">–</span>' };
      const rowOf = (s) => `<tr><td class="mono">${s.id}</td><td>${esc(s.name)}</td><td class="muted-text">${esc(groupOf(c.id, s.id)?.name || '–')}</td><td>${badge[statusOf(s.id)]}</td><td class="ctr">${sub[s.id]?.link ? `<a href="${esc(sub[s.id].link)}" target="_blank" rel="noopener">คลิก</a>` : '<span class="muted-text">–</span>'}</td><td class="ctr"><input class="input input-sm score-input mono" data-s="${s.id}" inputmode="decimal" value="${shown(s.id) ?? ''}" aria-label="คะแนน ${esc(s.name)}" ${s.id in pending ? 'style="border-color:var(--warn);background:var(--warn-bg)"' : ''}></td><td><input class="input input-sm note-input" data-n="${s.id}" value="${esc(nt[s.id] || '')}" placeholder="–" aria-label="หมายเหตุ ${esc(s.name)}"></td></tr>`;
      const ghead = (g, m) => { const vals = m.map(s => shown(s.id)); const same = m.length && vals.every(v => v === vals[0]) && vals[0] != null; const nSub = m.filter(s => sub[s.id]).length; const nSc = m.filter(s => shown(s.id) != null).length;
        return `<tr class="grp-row"><td colspan="5"><b>${esc(g.name)}</b> <span class="mt-sub">${m.length} คน${a.submitMode === 'none' ? '' : ` · ส่งแล้ว ${nSub}/${m.length}`} · มีคะแนน ${nSc}/${m.length}</span></td><td class="ctr"><input class="input input-sm score-input mono grp-input" data-gs="${g.id}" inputmode="decimal" value="${same ? vals[0] : ''}" placeholder="${same ? '' : 'ทั้งกลุ่ม'}" title="ให้คะแนนทั้งกลุ่ม ${esc(g.name)}" aria-label="คะแนนทั้งกลุ่ม ${esc(g.name)}"></td><td class="small faint">${same ? 'ทุกคนได้เท่ากัน' : nSc ? 'คะแนนต่างกัน · แก้รายคนได้' : 'ใส่คะแนนเพื่อให้ทั้งกลุ่ม'}</td></tr>`; };
      let body;
      if (byGroup) { const secs = groups.map(g => ({ g, m: studs.filter(s => g.members.includes(s.id)) })).filter(x => x.m.length); const lone = studs.filter(s => !gOf(s.id));
        body = secs.map(x => ghead(x.g, x.m) + x.m.map(rowOf).join('')).join('') + (lone.length ? `<tr class="grp-row"><td colspan="7"><b>ยังไม่มีกลุ่ม</b> <span class="mt-sub">${lone.length} คน</span></td></tr>` + lone.map(rowOf).join('') : ''); }
      else body = studs.map(rowOf).join('');
      if (!studs.length) body = `<tr><td colspan="7" class="empty small">ไม่พบนักศึกษาตามเงื่อนไข</td></tr>`;
      b.innerHTML = `<section class="card"><div class="score-tb"><div class="tb-row">${modeSeg('one')}<select class="input" id="aSel">${as.map(x => `<option value="${x.id}" ${x.id === aid ? 'selected' : ''}>${esc(x.title)} (เต็ม ${x.max})</option>`).join('')}</select><div class="tb-actions">${a.type === 'group' ? `<button class="btn btn-soft btn-sm" id="grp">${ic('users')}ให้คะแนนรายกลุ่ม</button>` : ''}<button class="btn btn-ghost btn-sm" id="paste">${ic('copy')}วางคะแนน</button><button class="btn btn-ghost btn-sm" id="imp">${ic('upload')}นำเข้าคะแนน</button><button class="btn btn-ghost btn-sm" id="exp">${ic('download')}ส่งออก</button></div></div><div class="tb-row"><div class="seg"><button data-f="all">ทั้งหมด</button><button data-f="pending">รอตรวจ</button><button data-f="missing">ยังไม่มีคะแนน</button><button data-f="nogroup">ยังไม่มีกลุ่ม</button></div><select class="input input-sm" id="sGrp" aria-label="เลือกกลุ่ม"><option value="all">ทุกกลุ่ม</option>${groups.map(g => `<option value="${g.id}" ${gsel === g.id ? 'selected' : ''}>${esc(g.name)} (${g.members.length} คน)</option>`).join('')}<option value="none" ${gsel === 'none' ? 'selected' : ''}>ยังไม่มีกลุ่ม</option></select><label class="tgl"><input type="checkbox" id="sByG" ${byGroup ? 'checked' : ''}> แสดงเป็นรายกลุ่ม</label><label class="search">${ic('search')}<input id="sq" placeholder="ค้นหารหัสหรือชื่อ" value="${esc(term)}"></label></div></div>
      <div class="toolbar small muted-text" style="gap:18px"><span>${a.type === 'group' ? 'งานกลุ่ม' : 'งานเดี่ยว'} · กำหนดส่ง ${fmtDate(a.due)}</span><span>มีคะแนน <b style="color:var(--ink)">${filled}/${N}</b></span><span>ส่งงาน <b style="color:var(--ink)">${a.submitMode === 'none' ? '–' : Object.keys(sub).length + '/' + N}</b></span><span class="grow"></span><span>ช่องว่าง = ยังไม่มีคะแนน · 0 = ได้ศูนย์คะแนน</span></div>
      <div class="table-wrap"><table class="tbl score-tbl ${byGroup ? 'by-grp' : ''}"><colgroup><col class="c-id"><col class="c-name"><col class="c-grp"><col class="c-st"><col class="c-link"><col class="c-sc"><col class="c-note"></colgroup><thead><tr><th>รหัส</th><th>ชื่อ–นามสกุล</th><th>กลุ่ม</th><th>สถานะส่ง</th><th class="ctr">ลิงก์งาน</th><th class="ctr">คะแนน <span class="faint">/ ${a.max}</span></th><th>หมายเหตุ</th></tr></thead><tbody>${body}</tbody></table></div><div class="pager" style="position:sticky;bottom:0;z-index:4;background:var(--surface);border-top:1px solid var(--line-soft);border-radius:0 0 var(--radius) var(--radius)"><span class="info">${nPend ? `<b style="color:var(--warn)">มีคะแนนที่แก้ไขแต่ยังไม่บันทึก ${nPend} รายการ</b>` : 'แก้คะแนนในช่อง แล้วกด “ตรวจสอบและบันทึกคะแนน” · หมายเหตุบันทึกอัตโนมัติ'}</span>${nPend ? '<button class="btn btn-ghost btn-sm" id="discard" style="min-width:auto">ยกเลิกการแก้ไข</button>' : ''}<button class="btn btn-primary btn-sm" id="review" style="min-width:auto" ${nPend ? '' : 'disabled'}>${ic('check')}ตรวจสอบและบันทึกคะแนน</button></div></section>`;
      $$('.seg button[data-f]', b).forEach(x => { x.classList.toggle('on', x.dataset.f === filter); x.onclick = () => { filter = x.dataset.f; draw(); }; });
      bindModeSeg(b, c, () => Object.keys(pending).length);
      $('#aSel', b).onchange = (e) => { if (Object.keys(pending).length && !window.confirm('มีคะแนนที่ยังไม่บันทึก ต้องการทิ้งการแก้ไขหรือไม่')) { e.target.value = aid; return; } pending = {}; aid = e.target.value; history.replaceState(null, '', `#/course/${c.id}/scores?a=${aid}`); draw(); };
      $('#sGrp', b).onchange = (e) => { gsel = e.target.value; draw(); };
      $('#sByG', b).onchange = (e) => { byGroup = e.target.checked; localStorage.setItem('spu-sc-scoregroup', byGroup ? '1' : '0'); draw(); };
      $$('[data-gs]', b).forEach(gi => {
        gi.onchange = () => { const g = groups.find(x => x.id === gi.dataset.gs); const v = gi.value.trim(); if (v === '') return; const n = Number(v);
          if (isNaN(n) || n < 0 || n > a.max) { toast(`คะแนนต้องอยู่ระหว่าง 0–${a.max}`, 'err'); gi.value = ''; gi.focus(); return; }
          const m = courseStudents(c.id).filter(s => g.members.includes(s.id)); m.forEach(s => { if ((sc[s.id] ?? null) === n) delete pending[s.id]; else pending[s.id] = n; });
          toast(`ใส่คะแนน ${n} ให้ ${g.name} ${m.length} คน · กดตรวจสอบและบันทึกเพื่อยืนยัน`); setTimeout(() => { draw(); const nx = $$('[data-gs]', b); const i = nx.findIndex(x => x.dataset.gs === g.id); (nx[i + 1] || $(`[data-gs="${g.id}"]`, b))?.focus(); }, 0); };
        gi.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); gi.blur(); } };
      });
      $('#sq', b).oninput = (e) => { term = e.target.value.toLowerCase(); const pos = e.target.selectionStart; draw(); const i = $('#sq', b); i.focus(); i.setSelectionRange(pos, pos); };
      $$('[data-s]', b).forEach(inp => {
        inp.onchange = () => { const sid = inp.dataset.s; const v = inp.value.trim(); let n = null; if (v !== '') { n = Number(v); if (isNaN(n) || n < 0 || n > a.max) { toast(`คะแนนต้องอยู่ระหว่าง 0–${a.max}`, 'err'); inp.value = shown(sid) ?? ''; inp.focus(); return; } } if ((sc[sid] ?? null) === n) delete pending[sid]; else pending[sid] = n; setTimeout(() => { const f = document.activeElement?.dataset?.s; const n2 = document.activeElement?.dataset?.n; draw(); const t = f ? $(`[data-s="${f}"]`, b) : n2 ? $(`[data-n="${n2}"]`, b) : null; if (t) { t.focus(); t.select?.(); } }, 0); };
        inp.onkeydown = (e) => { if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); const all = $$('[data-s]', b); all[all.indexOf(inp) + 1]?.focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); const all = $$('[data-s]', b); all[all.indexOf(inp) - 1]?.focus(); } };
      });
      $$('[data-n]', b).forEach(inp => inp.onchange = () => { nt[inp.dataset.n] = inp.value; save(); });
      $('#exp', b).onclick = () => exportRows(`${c.code}-${a.title}`, [['รหัส', 'ชื่อ-นามสกุล', 'กลุ่ม', 'สถานะส่ง', 'ลิงก์', 'คะแนน', 'หมายเหตุ'], ...courseStudents(c.id).map(s => [s.id, s.name, groupOf(c.id, s.id)?.name || '', sub[s.id] ? 'ส่งแล้ว' : 'ยังไม่ส่ง', sub[s.id]?.link || '', sc[s.id] ?? '', nt[s.id] || ''])], 'xls');
      $('#imp', b).onclick = () => importScores(c, a, draw);
      $('#paste', b).onclick = () => pasteScores(c, a, sc, pending, draw);
      if ($('#discard', b)) $('#discard', b).onclick = () => { pending = {}; draw(); };
      $('#review', b).onclick = () => reviewScores(c, a, sc, pending, 'บันทึกในตาราง', () => { pending = {}; draw(); });
      if ($('#grp', b)) $('#grp', b).onclick = () => groupScore(c, a, draw);
    };
    draw();
  }

  const modeSeg = (m) => `<div class="seg mode-seg" role="group" aria-label="รูปแบบการแสดงคะแนน"><button type="button" data-mode="one" class="${m === 'one' ? 'on' : ''}">${ic('clipboard')}งานเดียว</button><button type="button" data-mode="multi" class="${m === 'multi' ? 'on' : ''}">${ic('viewGrid')}สมุดคะแนนรวม</button></div>`;
  function bindModeSeg(b, c, dirty) {
    $$('[data-mode]', b).forEach(x => x.onclick = () => {
      if (x.classList.contains('on')) return;
      if (dirty() && !window.confirm('มีคะแนนที่ยังไม่บันทึก ต้องการทิ้งการแก้ไขหรือไม่')) return;
      localStorage.setItem('spu-sc-scoreview', x.dataset.mode); delete document.body.dataset.dirty; location.hash = `/course/${c.id}/scores?view=${x.dataset.mode}`;
    });
  }
  function scoresMulti(b, c, as) {
    const KEY = 'spu-sc-scorecols-' + c.id;
    let sel; try { sel = JSON.parse(localStorage.getItem(KEY)); } catch (e) { sel = null; }
    sel = (Array.isArray(sel) ? sel : as.map(a => a.id)).filter(id => as.some(a => a.id === id)); if (!sel.length) sel = as.map(a => a.id);
    let term = '', filter = 'all', pending = {}; let byGroup = localStorage.getItem('spu-sc-scoregroup') === '1'; let gsel = 'all';
    const key = (aid, sid) => aid + '|' + sid;
    const cur = (aid, sid) => { const k = key(aid, sid); return k in pending ? pending[k] : (D().scores[aid] || {})[sid]; };
    const totalW = as.reduce((t, a) => t + (+a.weight || 0), 0) || 1;
    const GB = { A: '#1F7A4D', 'B+': '#2E9460', B: '#4FA66A', 'C+': '#8C7320', C: '#9A5F10', 'D+': '#D46A2C', D: '#C24E2C', F: '#B42318' };
    const res = (sid) => { let sum = 0, miss = 0; for (const a of as) { const v = cur(a.id, sid); if (v == null) miss++; else sum += (v / a.max) * (+a.weight || 0); } const pct = sum / totalW * 100; return { pct, miss, grade: miss ? null : gradeOf(pct, c.gradeCriteria) }; };
    const pctHTML = (r) => `<b>${r.pct.toFixed(1)}</b>${r.miss ? `<div class="mt-sub">ขาด ${r.miss} งาน</div>` : ''}`;
    const grHTML = (r) => r.grade ? `<span class="gb-grade" style="--g:${GB[r.grade]}">${r.grade}</span>` : `<span class="gb-grade gb-wait" title="ยังขาดคะแนน ${r.miss} งาน">รอ</span>`;
    const draw = () => {
      const cols = as.filter(a => sel.includes(a.id)); const N = D().enroll[c.id].length;
      let studs = courseStudents(c.id).filter(s => (s.id + s.name).toLowerCase().includes(term));
      if (filter === 'missing') studs = studs.filter(s => cols.some(a => cur(a.id, s.id) == null));
      const groups = (D().groups[c.id] || []); const gOf = (sid) => groups.find(g => g.members.includes(sid));
      if (gsel === 'none') studs = studs.filter(s => !gOf(s.id)); else if (gsel !== 'all') studs = studs.filter(s => gOf(s.id)?.id === gsel);
      const maxSum = cols.reduce((t, a) => t + (+a.max || 0), 0); const nPend = Object.keys(pending).length; if (nPend) document.body.dataset.dirty = '1'; else delete document.body.dataset.dirty;
      const filled = (a) => courseStudents(c.id).filter(s => cur(a.id, s.id) != null).length;
      b.innerHTML = `<section class="card"><div class="toolbar">${modeSeg('multi')}<div class="seg"><button data-f="all">ทั้งหมด</button><button data-f="missing">ยังไม่มีคะแนนบางงาน</button></div><select class="input input-sm" id="mGrp" style="width:auto" aria-label="เลือกกลุ่ม"><option value="all">ทุกกลุ่ม</option>${groups.map(g => `<option value="${g.id}" ${gsel === g.id ? 'selected' : ''}>${esc(g.name)} (${g.members.length} คน)</option>`).join('')}<option value="none" ${gsel === 'none' ? 'selected' : ''}>ยังไม่มีกลุ่ม</option></select><label class="tgl"><input type="checkbox" id="mByG" ${byGroup ? 'checked' : ''}> แสดงเป็นรายกลุ่ม</label><label class="search">${ic('search')}<input id="mq" placeholder="ค้นหารหัสหรือชื่อ" value="${esc(term)}"></label><span class="grow"></span><button class="btn btn-ghost btn-sm" id="mExp">${ic('download')}ส่งออก</button></div>
        <div class="col-pick"><span class="small muted-text">แสดงงาน:</span><button type="button" class="chip ${sel.length === as.length ? 'on' : ''}" data-all>ทุกงาน (${as.length})</button>${as.map(a => `<button type="button" class="chip ${sel.includes(a.id) ? 'on' : ''}" data-col="${a.id}" aria-pressed="${sel.includes(a.id)}">${esc(a.title)}</button>`).join('')}</div>
        ${(() => { const rs = courseStudents(c.id).map(s => res(s.id)); const done = rs.filter(r => r.grade); const avg = rs.length ? rs.reduce((t, r) => t + r.pct, 0) / rs.length : 0; const dist = {}; done.forEach(r => dist[r.grade] = (dist[r.grade] || 0) + 1);
          return `<div class="gb-sum"><div><span class="k">ค่าเฉลี่ยร้อยละ (ถ่วงน้ำหนัก)</span><span class="v">${avg.toFixed(1)}</span></div><div><span class="k">คะแนนครบทุกงาน</span><span class="v">${done.length}<small>/${rs.length} คน</small></span></div><div class="gb-dist"><span class="k">เกรด (เฉพาะคนที่คะแนนครบ)</span><span class="v">${done.length ? Object.keys(GB).filter(g => dist[g]).map(g => `<span class="gb-chip" style="--g:${GB[g]}" title="เกรด ${g} ${dist[g]} คน"><span class="gb-grade">${g}</span><b>${dist[g]}</b></span>`).join('') : '<small>ยังไม่มี</small>'}</span></div></div>`; })()}
        <div class="table-wrap"><table class="tbl multi-tbl" style="min-width:${96 + 240 + 104 + cols.length * 124}px"><thead><tr><th class="mt-id" data-label="รหัส">รหัส</th><th class="mt-name" data-label="">ชื่อ–นามสกุล</th>${cols.map(a => `<th class="num mt-col" title="${esc(a.title)}" data-label="${esc(a.title)} /${a.max}"><div class="mt-h">${esc(a.title)}</div><div class="mt-sub">เต็ม ${a.max} · <span title="มีคะแนนแล้ว">${filled(a)}/${N}</span></div></th>`).join('')}<th class="num mt-total" data-label="รวม /${maxSum}">รวม<div class="mt-sub">เต็ม ${maxSum}</div></th><th class="num mt-pct" data-label="ร้อยละ" title="คิดจากทุกงานตามน้ำหนัก">ร้อยละ<div class="mt-sub">ถ่วงน้ำหนัก</div></th><th class="mt-grade" data-label="เกรด">เกรด</th></tr></thead>
        <tbody>${(() => { const rowOf = (s) => { const tot = cols.reduce((t, a) => t + (+cur(a.id, s.id) || 0), 0); const miss = cols.filter(a => cur(a.id, s.id) == null).length;
          return `<tr><td class="mono mt-id">${s.id}</td><td class="mt-name">${esc(s.name)}</td>${cols.map(a => { const v = cur(a.id, s.id); const ch = key(a.id, s.id) in pending; return `<td class="num mt-cell"><input class="input input-sm score-input mono ${ch ? 'changed' : ''}" data-a="${a.id}" data-s="${s.id}" inputmode="decimal" value="${v ?? ''}" placeholder="–" aria-label="${esc(s.name)} ${esc(a.title)}"></td>`; }).join('')}<td class="num mt-total"><b>${Math.round(tot * 100) / 100}</b>${miss ? `<div class="mt-sub">ขาด ${miss} งาน</div>` : ''}</td>${(() => { const r = res(s.id); return `<td class="num mt-pct">${pctHTML(r)}</td><td class="mt-grade">${grHTML(r)}</td>`; })()}</tr>`; };
          if (!studs.length) return `<tr><td colspan="${cols.length + 5}"><div class="empty"><p>ไม่พบนักศึกษา</p></div></td></tr>`;
          if (!byGroup) return studs.map(rowOf).join('');
          const secs = groups.map(g => ({ g, m: studs.filter(s => g.members.includes(s.id)) })).filter(x => x.m.length); const lone = studs.filter(s => !gOf(s.id));
          const ghead = (g, m) => `<tr class="grp-row"><td class="mt-id"></td><td class="mt-name"><b>${esc(g.name)}</b> <span class="mt-sub">${m.length} คน</span></td>${cols.map(a => { const vals = m.map(s => cur(a.id, s.id)); const same = vals.every(v => v === vals[0]) && vals[0] != null; return `<td class="num mt-cell"><input class="input input-sm score-input mono grp-input" data-ga="${a.id}" data-g="${g.id}" inputmode="decimal" value="${same ? vals[0] : ''}" placeholder="${same ? '' : 'ทั้งกลุ่ม'}" title="ให้คะแนนทั้งกลุ่ม ${esc(g.name)}" aria-label="คะแนนทั้งกลุ่ม ${esc(g.name)} ${esc(a.title)}"></td>`; }).join('')}<td class="mt-total"></td><td class="mt-pct"></td><td class="mt-grade"></td></tr>`;
          return secs.map(x => ghead(x.g, x.m) + x.m.map(rowOf).join('')).join('') + (lone.length ? `<tr class="grp-row"><td class="mt-id"></td><td class="mt-name" colspan="${cols.length + 4}"><b>ยังไม่มีกลุ่ม</b> <span class="mt-sub">${lone.length} คน</span></td></tr>` + lone.map(rowOf).join('') : '');
        })()}</tbody></table></div>
        <div class="pager" style="position:sticky;bottom:0;z-index:4;background:var(--surface);border-top:1px solid var(--line-soft);border-radius:0 0 var(--radius) var(--radius)"><span class="info">${nPend ? `<b style="color:var(--warn)">มีคะแนนที่แก้ไขแต่ยังไม่บันทึก ${nPend} รายการ</b>` : 'แก้คะแนนในช่องได้ทุกงาน กด Enter หรือ Tab เพื่อไปช่องถัดไป แล้วกดบันทึก'}</span><span class="grow"></span>${nPend ? '<button class="btn btn-ghost btn-sm" id="mDiscard">ยกเลิกการแก้ไข</button>' : ''}<button class="btn btn-primary btn-sm" id="mSave" ${nPend ? '' : 'disabled'}>${ic('check')}ตรวจสอบและบันทึกคะแนน</button></div></section>`;
      $$('.seg button[data-f]', b).forEach(x => { x.classList.toggle('on', x.dataset.f === filter); x.onclick = () => { filter = x.dataset.f; draw(); }; });
      bindModeSeg(b, c, () => Object.keys(pending).length);
      const keep = () => localStorage.setItem(KEY, JSON.stringify(sel));
      $('[data-all]', b).onclick = () => { sel = sel.length === as.length ? [as[0].id] : as.map(a => a.id); keep(); draw(); };
      $$('[data-col]', b).forEach(x => x.onclick = () => { const id = x.dataset.col; if (sel.includes(id)) { if (sel.length === 1) { toast('ต้องเลือกอย่างน้อย 1 งาน', 'err'); return; } sel = sel.filter(v => v !== id); } else sel = as.filter(a => a.id === id || sel.includes(a.id)).map(a => a.id); keep(); draw(); });
      $('#mq', b).oninput = (e) => { term = e.target.value.toLowerCase(); const pos = e.target.selectionStart; draw(); const i = $('#mq', b); i.focus(); i.setSelectionRange(pos, pos); };
      $('#mGrp', b).onchange = (e) => { gsel = e.target.value; draw(); };
      $('#mByG', b).onchange = (e) => { byGroup = e.target.checked; localStorage.setItem('spu-sc-scoregroup', byGroup ? '1' : '0'); draw(); };
      $$('[data-ga]', b).forEach(gi => {
        gi.onchange = () => { const a = as.find(x => x.id === gi.dataset.ga), g = groups.find(x => x.id === gi.dataset.g), v = gi.value.trim(); if (v === '') return;
          const n = Number(v); if (isNaN(n) || n < 0 || n > a.max) { toast(`คะแนน "${a.title}" ต้องอยู่ระหว่าง 0–${a.max}`, 'err'); gi.value = ''; return; }
          for (const sid of g.members) { if (!(D().enroll[c.id] || []).includes(sid)) continue; const k = key(a.id, sid); if (((D().scores[a.id] || {})[sid] ?? null) === n) delete pending[k]; else pending[k] = n; }
          const pos = [gi.dataset.ga, gi.dataset.g]; draw(); toast(`ใส่คะแนน ${n} ให้ ${g.name} ทั้ง ${g.members.length} คนแล้ว (ยังไม่บันทึก) แก้รายคนได้ในแถวด้านล่าง`);
          const nx = $(`[data-ga="${pos[0]}"][data-g="${pos[1]}"]`, b); if (nx) nx.focus(); };
        gi.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); gi.blur(); } };
      });
      const inputs = $$('[data-a]', b); const nc = cols.length;
      inputs.forEach((inp, idx) => {
        inp.onchange = () => { const a = as.find(x => x.id === inp.dataset.a), sid = inp.dataset.s, v = inp.value.trim(); let n = null;
          if (v !== '') { n = Number(v); if (isNaN(n) || n < 0 || n > a.max) { toast(`คะแนน "${a.title}" ต้องอยู่ระหว่าง 0–${a.max}`, 'err'); inp.value = cur(a.id, sid) ?? ''; return; } }
          const k = key(a.id, sid); if (((D().scores[a.id] || {})[sid] ?? null) === n) delete pending[k]; else pending[k] = n;
          inp.classList.toggle('changed', k in pending);
          const info = $('.pager .info', b); const np = Object.keys(pending).length; if (info) info.innerHTML = np ? `<b style="color:var(--warn)">มีคะแนนที่แก้ไขแต่ยังไม่บันทึก ${np} รายการ</b>` : 'แก้คะแนนในช่องได้ทุกงาน';
          $('#mSave', b).disabled = !np;
          const tr = inp.closest('tr'); const tot = cols.reduce((t, a2) => t + (+cur(a2.id, sid) || 0), 0); const tb = tr.querySelector('.mt-total b'); if (tb) tb.textContent = Math.round(tot * 100) / 100;
          const r = res(sid); const pc = tr.querySelector('td.mt-pct'), gc = tr.querySelector('td.mt-grade'); if (pc) pc.innerHTML = pctHTML(r); if (gc) gc.innerHTML = grHTML(r); };
        inp.onkeydown = (e) => { let t = null;
          if (e.key === 'Enter' || e.key === 'ArrowDown') t = inputs[idx + nc]; else if (e.key === 'ArrowUp') t = inputs[idx - nc];
          else if (e.key === 'ArrowRight' && inp.selectionStart === inp.value.length) t = inputs[idx + 1]; else if (e.key === 'ArrowLeft' && inp.selectionStart === 0) t = inputs[idx - 1];
          if (t) { e.preventDefault(); t.focus(); t.select(); } };
      });
      if ($('#mDiscard', b)) $('#mDiscard', b).onclick = () => { pending = {}; draw(); };
      $('#mSave', b).onclick = () => {
        const rows = Object.entries(pending).map(([k, v]) => { const [aid, sid] = k.split('|'); return { a: as.find(x => x.id === aid), sid, old: (D().scores[aid] || {})[sid] ?? null, v }; });
        const fmt = (x) => x == null ? '<span class="muted-text">ว่าง</span>' : x;
        modal({ title: 'ตรวจสอบก่อนบันทึกคะแนน', wide: true, body: `<div class="note mb">จะบันทึก ${rows.length} รายการ จาก ${new Set(rows.map(r => r.a.id)).size} งาน ระบบเก็บประวัติการเปลี่ยนแปลงทุกรายการ</div><div class="table-wrap" style="max-height:320px"><table class="tbl"><thead><tr><th>งาน</th><th>รหัส</th><th>ชื่อ–นามสกุล</th><th class="num">เดิม</th><th class="num">ใหม่</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.a.title)}</td><td class="mono">${r.sid}</td><td>${esc(sname(r.sid))}</td><td class="num">${fmt(r.old)}</td><td class="num"><b>${fmt(r.v)}</b></td></tr>`).join('')}</tbody></table></div><div class="field mt"><label for="why">เหตุผล (ไม่บังคับ)</label><input class="input" id="why" placeholder="เช่น ตรวจงานครบแล้ว"></div>`,
          foot: `<button class="btn btn-ghost" data-close>กลับไปแก้ไข</button><button class="btn btn-primary" id="ok">${ic('check')}ยืนยันบันทึก ${rows.length} รายการ</button>`,
          onMount: (el, close) => $('#ok', el).onclick = () => { const why = $('#why', el).value.trim();
            for (const r of rows) { const sc = D().scores[r.a.id] = D().scores[r.a.id] || {}; sc[r.sid] = r.v; logScore(c.id, r.a.id, r.sid, r.old, r.v, 'ตารางคะแนนหลายงาน', why); }
            save(); close(); toast(`บันทึกคะแนน ${rows.length} รายการแล้ว`); pending = {}; draw(); } });
      };
      $('#mExp', b).onclick = () => { const all = courseStudents(c.id); const saved = (aid, sid) => (D().scores[aid] || {})[sid];
        const rs = (sid) => { let sum = 0, miss = 0; for (const a of as) { const v = saved(a.id, sid); if (v == null) miss++; else sum += (v / a.max) * (+a.weight || 0); } const pct = sum / totalW * 100; return { pct, miss, grade: miss ? '' : gradeOf(pct, c.gradeCriteria) }; };
        if (Object.keys(pending).length) toast('ส่งออกเฉพาะคะแนนที่บันทึกแล้ว คะแนนที่ยังไม่กดบันทึกจะไม่รวมในไฟล์');
        exportRows(`${c.code}-สมุดคะแนนรวม`, [['รหัส', 'ชื่อ-นามสกุล', ...cols.map(a => `${a.title} (${a.max})`), `รวม (${maxSum})`, 'ร้อยละ (ถ่วงน้ำหนัก)', 'เกรด', 'ขาดคะแนน (งาน)'], ...all.map(s => { const r = rs(s.id); return [s.id, s.name, ...cols.map(a => saved(a.id, s.id) ?? ''), cols.reduce((t, a) => t + (+saved(a.id, s.id) || 0), 0), Math.round(r.pct * 10) / 10, r.grade, r.miss]; })]); };
    };
    draw();
  }

  function logScore(cid, aid, sid, oldV, newV, channel, note) { (D().audit = D().audit || []).unshift({ at: new Date().toISOString(), by: me().name, channel, cid, aid, sid, old: oldV ?? null, new: newV ?? null, note: note || '' }); }
  window.SC.logScore = logScore; window.SC.reviewScores = (...a) => reviewScores(...a);
  function reviewScores(c, a, sc, pending, channel, done) {
    const rows = Object.entries(pending).map(([sid, v]) => ({ sid, old: sc[sid] ?? null, v }));
    const fmt = (x) => x == null ? '<span class="muted-text">ว่าง</span>' : x;
    const kind = (r) => r.old == null ? ['เพิ่มใหม่', 'b-ok'] : r.v == null ? ['ลบคะแนน', 'b-bad'] : ['แก้ไข', 'b-blue'];
    modal({ title: 'ตรวจสอบก่อนบันทึกคะแนน', wide: true, body: `<div class="note mb">หัวข้อ <b>${esc(a.title)}</b> (เต็ม ${a.max}) · จะบันทึก ${rows.length} รายการ ตรวจค่าเดิมและค่าใหม่ก่อนยืนยัน ระบบจะเก็บประวัติการเปลี่ยนแปลงทุกรายการ</div><div class="table-wrap" style="max-height:320px"><table class="tbl"><thead><tr><th>รหัส</th><th>ชื่อ–นามสกุล</th><th class="num">ค่าเดิม</th><th class="c">→</th><th class="num">ค่าใหม่</th><th>ประเภท</th></tr></thead><tbody>${rows.map(r => { const k = kind(r); return `<tr><td class="mono">${r.sid}</td><td>${esc(sname(r.sid))}</td><td class="num mono">${fmt(r.old)}</td><td class="c muted-text">→</td><td class="num mono"><b>${fmt(r.v)}</b></td><td><span class="badge ${k[1]}">${k[0]}</span></td></tr>`; }).join('')}</tbody></table></div><div class="field mt"><label>เหตุผล/หมายเหตุ (ไม่บังคับ)</label><input class="input" id="why" placeholder="เช่น แก้คะแนนหลังตรวจทานใหม่"></div>`,
      foot: `<button class="btn btn-ghost" data-close>กลับไปแก้ไข</button><button class="btn btn-primary" id="ok">${ic('check')}ยืนยันบันทึก ${rows.length} รายการ</button>`,
      onMount: (el, close) => $('#ok', el).onclick = () => { const why = $('#why', el).value.trim(); for (const r of rows) { sc[r.sid] = r.v; logScore(c.id, a.id, r.sid, r.old, r.v, channel, why); } save(); close(); toast(`บันทึกคะแนน ${rows.length} รายการแล้ว`); done(); } });
  }
  function pasteScores(c, a, sc, pending, done) {
    modal({ title: 'วางคะแนนจากคลิปบอร์ด', wide: true, body: `<p class="small muted-text mb">คัดลอกจาก Excel หรือ Google Sheets 2 คอลัมน์ คือ รหัสนักศึกษา และคะแนน (หรือ 3 คอลัมน์ รหัส ชื่อ คะแนน) แล้ววางด้านล่าง</p><textarea class="input mono" id="t" style="min-height:160px" placeholder="66010001	8.5&#10;66010002	9"></textarea><div id="pv" class="mt"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-ghost" id="chk">ตรวจตัวอย่าง</button><button class="btn btn-primary" id="ok" disabled>ใส่ลงตาราง</button>`,
      onMount: (el, close) => { let good = [];
        $('#chk', el).onclick = () => { const ids = new Set(D().enroll[c.id]); const seen = new Set(); good = [];
          const rows = parseCSV($('#t', el).value).map(r => { const id = (r[0] || '').replace(/\s/g, ''); const v = (r[r.length - 1] || '').trim(); const nm = r.length >= 3 ? r[1] : ''; let why = '';
            if (!ids.has(id)) why = 'ไม่พบรหัสในรายวิชา'; else if (seen.has(id)) why = 'รหัสซ้ำ'; else if (nm && nm.replace(/\s+/g, '') !== sname(id).replace(/\s+/g, '')) why = 'ชื่อไม่ตรงกับระบบ'; else if (v !== '' && (isNaN(+v) || +v < 0 || +v > a.max)) why = `คะแนนต้องอยู่ระหว่าง 0–${a.max}`;
            seen.add(id); if (!why) good.push([id, v === '' ? null : +v]); return { id, v, why }; });
          $('#pv', el).innerHTML = `<div class="note ${rows.some(r => r.why) ? 'warn' : ''} mb">ใช้ได้ ${good.length} รายการ · มีปัญหา ${rows.filter(r => r.why).length} รายการ (รายการที่มีปัญหาจะไม่ถูกใส่)</div><div class="table-wrap" style="max-height:220px"><table class="tbl"><thead><tr><th>รหัส</th><th>ชื่อในระบบ</th><th class="num">คะแนน</th><th>ผล</th></tr></thead><tbody>${rows.map(r => `<tr><td class="mono">${esc(r.id)}</td><td>${esc(sname(r.id))}</td><td class="num">${esc(r.v)}</td><td>${r.why ? `<span class="badge b-bad">${r.why}</span>` : '<span class="badge b-ok">พร้อม</span>'}</td></tr>`).join('')}</tbody></table></div>`;
          $('#ok', el).disabled = !good.length; };
        $('#ok', el).onclick = () => { for (const [id, v] of good) { if ((sc[id] ?? null) === v) delete pending[id]; else pending[id] = v; } close(); toast(`ใส่คะแนน ${good.length} รายการลงตาราง กรุณาตรวจสอบและบันทึก`); done(); }; } });
  }

  function groupScore(c, a, done) {
    const gs = D().groups[c.id];
    modal({ title: 'ให้คะแนนรายกลุ่ม · ' + a.title, wide: true, body: `<div class="note mb">คะแนนจะบันทึกให้สมาชิกตามรายชื่อกลุ่ม ณ เวลาที่กดบันทึก หากย้ายกลุ่มภายหลัง คะแนนที่บันทึกแล้วจะไม่เปลี่ยนอัตโนมัติ</div><div class="table-wrap"><table class="tbl"><thead><tr><th>กลุ่ม</th><th>สมาชิก</th><th class="num">คะแนน (เต็ม ${a.max})</th></tr></thead><tbody>${gs.map(g => `<tr><td><b>${esc(g.name)}</b></td><td class="small">${g.members.map(m => `<div class="member"><span class="id">${m}</span><span>${esc(sname(m))}</span></div>`).join('')}</td><td class="num"><input class="input input-sm score-input" data-g="${g.id}" inputmode="decimal"></td></tr>`).join('')}</tbody></table></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึกคะแนนกลุ่ม</button>`,
      onMount: (el, close) => $('#ok', el).onclick = () => { let n = 0, bad = 0; $$('[data-g]', el).forEach(i => { if (i.value.trim() === '') return; const v = +i.value; if (isNaN(v) || v < 0 || v > a.max) { bad++; return; } const g = gs.find(x => x.id === i.dataset.g); for (const m of [...g.members]) { logScore(c.id, a.id, m, D().scores[a.id][m], v, 'คะแนนกลุ่ม · ' + g.name); D().scores[a.id][m] = v; n++; } }); if (bad) { toast(`มี ${bad} กลุ่มที่คะแนนไม่ถูกต้อง`, 'err'); return; } save(); close(); toast(`บันทึกคะแนนให้สมาชิก ${n} คน`); done(); } });
  }

  function importScores(c, a, done) {
    // ขั้นตอน: เลือกไฟล์ → เลือกแถวหัวตาราง → จับคู่คอลัมน์ → ตรวจสอบ → ยืนยัน → แสดงผล
    let raw = [], headerRow = 0, map = {}, replace = false, checked = [];
    const m = modal({ title: 'นำเข้าคะแนน · ' + a.title, wide: true, body: '<div id="wiz"></div>', foot: '<div id="wfoot" class="row"></div>' });
    const el = m.el; const steps = ['เลือกไฟล์', 'แถวหัวตาราง', 'จับคู่คอลัมน์', 'ตรวจสอบ', 'ผลลัพธ์'];
    const stepBar = (i) => `<div class="steps">${steps.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><div class="small muted-text mb">ขั้นที่ ${i + 1}/5 · ${steps[i]} · หัวข้อ: <b>${esc(a.title)}</b> (เลือกไว้แล้ว)</div>`;
    const W = (h) => $('#wiz', el).innerHTML = h; const F = (h) => $('#wfoot', el).innerHTML = h;
    function s1() { W(stepBar(0) + `<div class="field"><label>ไฟล์ Excel หรือ CSV</label><input type="file" class="input" id="f" accept=".xlsx,.xls,.csv,.txt"><div class="help">รองรับ .xlsx และ .csv หรือคัดลอกตารางมาวางด้านล่าง</div></div><div class="field"><label>หรือวางตาราง</label><textarea class="input" id="p" placeholder="รหัส,ชื่อ-นามสกุล,คะแนน"></textarea></div><button class="btn btn-ghost btn-sm" id="sample">${ic('download')}ดาวน์โหลดไฟล์ตัวอย่าง</button>`); F(`<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="n" disabled>ถัดไป</button>`);
      const set = (t) => { raw = parseCSV(t); $('#n', el).disabled = raw.length < 2; };
      $('#f', el).onchange = (e) => e.target.files[0] && window.SC.fileText(e.target.files[0]).then(set, () => {}); $('#p', el).oninput = (e) => set(e.target.value);
      $('#sample', el).onclick = () => exportRows('score-template', [['รหัสนักศึกษา', 'ชื่อ-นามสกุล', 'คะแนน'], ...courseStudents(c.id).slice(0, 5).map(s => [s.id, s.name, ''])], 'xls');
      $('#n', el).onclick = s2; }
    function s2() { W(stepBar(1) + `<p class="mb">เลือกแถวที่เป็นหัวตาราง</p><div class="table-wrap" style="max-height:300px"><table class="tbl"><tbody>${raw.slice(0, 8).map((r, i) => `<tr><td><input type="radio" name="hr" value="${i}" ${i === headerRow ? 'checked' : ''}></td>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); F(`<button class="btn btn-ghost" id="bk">ย้อนกลับ</button><button class="btn btn-primary" id="n">ถัดไป</button>`);
      $('#bk', el).onclick = s1; $('#n', el).onclick = () => { headerRow = +($('input[name=hr]:checked', el)?.value || 0); s3(); }; }
    function s3() { const h = raw[headerRow]; const guess = (re) => h.findIndex(x => re.test(x)); map = { id: map.id ?? Math.max(0, guess(/รหัส|id/i)), name: map.name ?? guess(/ชื่อ|name/i), score: map.score ?? Math.max(0, guess(/คะแนน|score|point/i)) };
      const sel = (k) => `<select class="input" data-k="${k}">${k === 'name' ? '<option value="-1">— ไม่ใช้ —</option>' : ''}${h.map((x, i) => `<option value="${i}" ${map[k] === i ? 'selected' : ''}>${esc(x || 'คอลัมน์ ' + (i + 1))}</option>`).join('')}</select>`;
      W(stepBar(2) + `<div class="row-2"><div class="field"><label>รหัสนักศึกษา</label>${sel('id')}</div><div class="field"><label>ชื่อ–นามสกุล (ใช้ตรวจความตรงกัน)</label>${sel('name')}</div></div><div class="field"><label>คะแนน</label>${sel('score')}</div><label class="flex small"><input type="checkbox" id="rp" ${replace ? 'checked' : ''}> แทนคะแนนเดิม (เฉพาะรายการที่จับคู่สำเร็จ)</label>`); F(`<button class="btn btn-ghost" id="bk">ย้อนกลับ</button><button class="btn btn-primary" id="n">ตรวจสอบ</button>`);
      $('#bk', el).onclick = s2; $('#n', el).onclick = () => { $$('[data-k]', el).forEach(s => map[s.dataset.k] = +s.value); replace = $('#rp', el).checked; s4(); }; }
    function s4() {
      const ids = new Set(D().enroll[c.id]); const seen = new Set(); const norm = (s) => s.replace(/\s+/g, '').replace(/^(นาย|นางสาว|นาง|น\.ส\.)/, '');
      checked = raw.slice(headerRow + 1).map((r, i) => { const id = (r[map.id] || '').replace(/\s/g, ''); const nm = map.name >= 0 ? r[map.name] || '' : ''; const v = (r[map.score] ?? '').trim(); const old = D().scores[a.id][id];
        let st = 'ok', why = 'สำเร็จ';
        if (!ids.has(id)) { st = 'fail'; why = 'ไม่พบรหัสในรายวิชา'; }
        else if (seen.has(id)) { st = 'fail'; why = 'รหัสซ้ำในไฟล์'; }
        else if (nm && norm(nm) !== norm(sname(id))) { st = 'fail'; why = `รหัสตรงแต่ชื่อต่าง (ระบบ: ${sname(id)})`; }
        else if (v === '') { st = 'skip'; why = 'ช่องคะแนนว่าง'; }
        else if (isNaN(+v) || +v < 0 || +v > a.max) { st = 'fail'; why = `คะแนนไม่อยู่ในช่วง 0–${a.max}`; }
        else if (old != null && !replace) { st = 'skip'; why = 'มีคะแนนเดิม (ไม่ได้เลือกแทน)'; }
        else if (old != null && replace) { st = 'replace'; why = `แทนค่าเดิม ${old}`; }
        seen.add(id); return { row: i + headerRow + 2, id, nm, v, st, why }; });
      const cnt = (k) => checked.filter(x => x.st === k).length;
      W(stepBar(3) + `<div class="grid g4 stats mb">${[['ok', 'สำเร็จ', 'b-ok'], ['replace', 'แทนค่าเดิม', 'b-blue'], ['skip', 'ข้าม', 'b-grey'], ['fail', 'ล้มเหลว', 'b-bad']].map(([k, l, cl]) => `<div class="card stat"><div class="label"><span class="badge ${cl}">${l}</span></div><div class="value">${cnt(k)}</div></div>`).join('')}</div><div class="table-wrap" style="max-height:280px"><table class="tbl"><thead><tr><th>แถว</th><th>รหัส</th><th>ชื่อในไฟล์</th><th class="num">คะแนน</th><th>ผล</th></tr></thead><tbody>${checked.map(x => `<tr><td class="mono">${x.row}</td><td class="mono">${esc(x.id)}</td><td>${esc(x.nm)}</td><td class="num">${esc(x.v)}</td><td><span class="badge ${{ ok: 'b-ok', replace: 'b-blue', skip: 'b-grey', fail: 'b-bad' }[x.st]}">${esc(x.why)}</span></td></tr>`).join('')}</tbody></table></div>`);
      F(`<button class="btn btn-ghost" id="bk">ย้อนกลับ</button><button class="btn btn-primary" id="n" ${cnt('ok') + cnt('replace') ? '' : 'disabled'}>ยืนยันบันทึก ${cnt('ok') + cnt('replace')} รายการ</button>`);
      $('#bk', el).onclick = s3; $('#n', el).onclick = s5; }
    function s5() { for (const x of checked) if (x.st === 'ok' || x.st === 'replace') { logScore(c.id, a.id, x.id, D().scores[a.id][x.id], +x.v, 'นำเข้าไฟล์'); D().scores[a.id][x.id] = +x.v; } save();
      const cnt = (k) => checked.filter(x => x.st === k).length; const probs = checked.filter(x => x.st === 'fail' || x.st === 'skip');
      W(stepBar(4) + `<div class="success"><div class="ring">${ic('check')}</div><h3>นำเข้าคะแนนเรียบร้อย</h3><p class="muted-text mt-s">สำเร็จ ${cnt('ok')} · แทนค่าเดิม ${cnt('replace')} · ข้าม ${cnt('skip')} · ล้มเหลว ${cnt('fail')}</p></div>`);
      F(`${probs.length ? `<button class="btn btn-ghost" id="dl">${ic('download')}ดาวน์โหลดรายการปัญหา (${probs.length})</button>` : ''}<button class="btn btn-primary" id="fin">เสร็จสิ้น</button>`);
      if (probs.length) $('#dl', el).onclick = () => exportRows('import-problems', [['แถว', 'รหัส', 'ชื่อในไฟล์', 'คะแนน', 'ผล', 'เหตุผล'], ...probs.map(x => [x.row, x.id, x.nm, x.v, x.st === 'fail' ? 'ล้มเหลว' : 'ข้าม', x.why])], 'csv');
      $('#fin', el).onclick = () => { m.close(); done(); }; }
    s1();
  }

  /* ---------------- Materials & announcements ---------------- */
  const CAT_IC = { 'เอกสาร': 'file', 'สไลด์': 'slides', 'วิดีโอ': 'video', 'ลิงก์': 'link', 'ไฟล์อื่น': 'folder' };
  /* สื่อการสอนจากแผนการสอน: แต่ละรายการในช่อง "สื่อ" ของแต่ละสัปดาห์กลายเป็นสื่อหนึ่งรายการ และตามแผนเมื่อแผนเปลี่ยน */
  function planMediaItems(c) {
    const out = [];
    (D().plan[c.id] || []).forEach(p => { const raw = String(p.media || '').trim(); if (!raw) return; const isSlide = /^สไลด์\s*:/.test(raw);
      raw.replace(/^สไลด์\s*:\s*/, '').split(/\s*[,;\n]\s*/).map(x => x.trim()).filter(Boolean).forEach(t => {
        const cat = isSlide || /สไลด์|slide|\.pptx?$|\.key$|\.ppsx$/i.test(t) ? 'สไลด์' : /วิดีโอ|วีดิโอ|video|youtube|youtu\.be|คลิป/i.test(t) ? 'วิดีโอ' : /^https?:\/\//i.test(t) ? 'ลิงก์' : 'เอกสาร';
        out.push({ key: p.id + '|' + t, title: t, cat, week: p.week, url: /^https?:\/\//i.test(t) ? t : '' }); }); });
    return out;
  }
  function mediaCell(c, p) {
    const raw = String(p.media || '').trim(); if (!raw) return ''; const pre = /^สไลด์\s*:/.test(raw) ? 'สไลด์: ' : '';
    const mats = D().materials[c.id] || [];
    return pre + raw.replace(/^สไลด์\s*:\s*/, '').split(/\s*[,;\n]\s*/).filter(Boolean).map(t => { const m = mats.find(x => x.planKey === p.id + '|' + t.trim()); return m ? `<button type="button" class="media-link" data-open-mat="${c.id}|${m.id}" title="เปิดดูสื่อ">${esc(t)}</button>` : esc(t); }).join(', ');
  }
  function syncPlanMaterials(c) {
    const list = (D().materials[c.id] = D().materials[c.id] || []); const skip = new Set(c.matSkip || []);
    const want = planMediaItems(c).filter(x => !skip.has(x.key)); const keys = new Set(want.map(x => x.key)); let changed = false;
    want.forEach(x => { const m = list.find(m => m.planKey === x.key);
      const du = window.SC.driveUrlFor ? window.SC.driveUrlFor(c, x.title) : '';
      if (m) { if (m.week !== x.week) { m.week = x.week; changed = true; } if (du && (!m.url || m.url === '#')) { m.url = du; changed = true; } }
      else { list.push({ id: uid('m'), title: x.title, cat: x.cat, url: x.url || du || '#', published: false, week: x.week, fromPlan: true, planKey: x.key, fileKey: c.id + '|' + x.title }); changed = true; } });
    for (let i = list.length - 1; i >= 0; i--) { const m = list[i]; if (!m.fromPlan || keys.has(m.planKey)) continue;
      if (m.url && m.url !== '#') { m.fromPlan = false; delete m.planKey; } else list.splice(i, 1); changed = true; }
    if (changed) save();
    return changed;
  }
  const rememberSkip = (c, items) => { const k = items.filter(m => m.fromPlan && m.planKey).map(m => m.planKey); if (k.length) c.matSkip = [...new Set([...(c.matSkip || []), ...k])]; };
  window.SC.syncPlanMaterials = syncPlanMaterials;
  function materialsTab(b, c) {
    const sel = new Set(); let wf = 'all';
    syncPlanMaterials(c);
    const draw = () => { const all = D().materials[c.id]; const weeks = D().plan[c.id]; const ms = all.filter(m => wf === 'all' || String(m.week || '') === wf).map((m, i) => [m, i]).sort((x, y) => ((+x[0].week || 999) - (+y[0].week || 999)) || x[1] - y[1]).map(x => x[0]);
      const wk = (m) => m.week ? `สัปดาห์ ${m.week}` : '<span class="faint">ไม่ระบุ</span>';
      b.innerHTML = `<section class="card"><div class="toolbar"><h3 class="grow">สื่อการสอน ${all.length} รายการ</h3><select class="input input-sm" id="wf" style="width:auto;flex:0 0 auto;max-width:200px"><option value="all">ทุกสัปดาห์</option>${weeks.map(p => `<option value="${p.week}" ${wf === String(p.week) ? 'selected' : ''}>สัปดาห์ ${p.week}</option>`).join('')}<option value="" ${wf === '' ? 'selected' : ''}>ไม่ระบุสัปดาห์</option></select><button class="btn btn-soft btn-sm" id="driveLk" title="ดึงลิงก์ของแต่ละไฟล์จากโฟลเดอร์รายวิชาใน Google Drive">${ic('link')}ลิงก์จาก Google Drive</button><button class="btn btn-ghost btn-sm" id="attachMany" title="เลือกไฟล์สไลด์หรือ .zip ระบบจะจับคู่ตามชื่อไฟล์ให้เอง">${ic('upload')}แนบไฟล์สไลด์</button><input type="file" id="attachIn" multiple accept=".zip,.pdf,.pptx,.ppsx,.ppt,.docx,.doc,.xlsx" hidden><button class="btn btn-primary btn-sm" id="add">${ic('plus')}เพิ่มสื่อ</button></div>
        <div class="bulk-bar ${sel.size ? 'on' : ''}"><b>${sel.size}</b> รายการที่เลือก<span class="grow"></span><button class="btn btn-soft btn-sm" id="bDrive">${ic('link')}ใส่ลิงก์ Drive</button><button class="btn btn-ghost btn-sm" id="bPub">เผยแพร่</button><button class="btn btn-ghost btn-sm" id="bDraft">ย้ายเป็นร่าง</button><button class="btn btn-danger btn-sm" id="bDel">${ic('trash')}ลบที่เลือก</button></div>
        <p class="alert-hint small" id="nfHint" hidden></p>
        <div class="table-wrap"><table class="tbl"><thead><tr><th style="width:36px"><input type="checkbox" id="all" aria-label="เลือกทั้งหมด" ${ms.length && ms.every(m => sel.has(m.id)) ? 'checked' : ''}></th><th>ชื่อสื่อ</th><th>หมวด</th><th>สัปดาห์</th><th>สถานะ</th><th class="num">จัดการ</th></tr></thead><tbody>${ms.map(m => `<tr><td><input type="checkbox" data-sel="${m.id}" ${sel.has(m.id) ? 'checked' : ''} aria-label="เลือก"></td><td class="wrap"><div class="flex">${ic(CAT_IC[m.cat] || 'file')}<span>${esc(m.title)}${m.fromPlan ? ' <span class="badge b-blue tiny-badge" title="ดึงมาจากช่องสื่อในแผนการสอน">จากแผนการสอน</span>' : ''}<span class="nofile" data-nf="${m.id}"></span></span></div></td><td class="small">${esc(m.cat)}</td><td class="small">${wk(m)}</td><td>${m.published ? '<span class="badge b-ok">เผยแพร่</span>' : '<span class="badge b-grey">ร่าง</span>'}</td><td class="actions-cell"><button class="btn btn-soft btn-sm" data-open-mat="${c.id}|${m.id}">${ic('eye')}เปิด</button><button class="btn btn-ghost btn-sm" data-e="${m.id}">แก้ไข</button><button class="btn btn-ghost btn-sm" data-t="${m.id}">${m.published ? 'ยกเลิกเผยแพร่' : 'เผยแพร่'}</button><button class="icon-btn" data-d="${m.id}" aria-label="ลบ">${ic('trash')}</button></td></tr>`).join('') || `<tr><td colspan="6"><div class="empty">${ic('folder')}<p>ยังไม่มีสื่อในหมวดนี้</p></div></td></tr>`}</tbody></table></div></section>`;
      $('#wf', b).onchange = (e) => { wf = e.target.value; sel.clear(); draw(); };
      $('#driveLk', b).onclick = () => window.SC.driveLinks(c, {}, draw);
      $('#bDrive', b).onclick = () => window.SC.driveLinks(c, { only: [...sel] }, () => { sel.clear(); draw(); });
      $('#attachMany', b).onclick = () => $('#attachIn', b).click();
      $('#attachIn', b).onchange = async (e) => { const fs = [...e.target.files]; if (!fs.length) return; toast('กำลังแนบไฟล์…'); try { const r = await window.SC.attachMaterialFiles(c, fs); toast(r.ok ? `แนบไฟล์ให้ ${r.ok} รายการแล้ว${r.miss.length ? ` · ไม่พบสื่อที่ชื่อตรงกัน ${r.miss.length} ไฟล์` : ''}` : 'ไม่พบสื่อที่ชื่อไฟล์ตรงกัน ลองกด แก้ไข แล้วแนบทีละรายการ'); } catch (err) { toast('แนบไฟล์ไม่สำเร็จ: ' + err.message); } draw(); };
      window.SC.fileStore && window.SC.fileStore.keys().then(keys => { let n = 0; ms.forEach(m => { if (window.SC.matHasFile(c.id, m, keys)) return; n++; const el = b.querySelector(`[data-nf="${m.id}"]`); if (el) el.innerHTML = ' <span class="badge b-warn tiny-badge" title="ยังไม่มีไฟล์หรือลิงก์ในเครื่องนี้ กดแนบไฟล์สไลด์ หรือ แก้ไข เพื่อใส่ลิงก์">ยังไม่มีไฟล์</span>'; const ob = b.querySelector(`[data-open-mat="${c.id}|${m.id}"]`); if (ob) { ob.removeAttribute('data-open-mat'); ob.innerHTML = ic('upload') + 'แนบไฟล์'; ob.onclick = () => form(m); } }); const hint = $('#nfHint', b); if (hint) { hint.hidden = !n; hint.innerHTML = `${ic('info')}มี <b>${n}</b> รายการที่ยังไม่มีไฟล์ในเครื่องนี้ (เช่น นำเข้าก่อนที่ระบบจะเก็บไฟล์) กด <b>แนบไฟล์สไลด์</b> แล้วเลือกไฟล์ .zip หรือไฟล์สไลด์ทั้งหมด ระบบจะจับคู่ตามชื่อไฟล์ให้ หรือกด <b>ลิงก์จาก Google Drive</b> เพื่อเปิดจาก Drive โดยไม่ต้องอัปโหลด`; } });
      $('#add', b).onclick = () => form(null); $$('[data-e]', b).forEach(x => x.onclick = () => form(all.find(m => m.id === x.dataset.e)));
      $$('[data-sel]', b).forEach(x => x.onchange = () => { x.checked ? sel.add(x.dataset.sel) : sel.delete(x.dataset.sel); draw(); });
      $('#all', b).onchange = (e) => { ms.forEach(m => e.target.checked ? sel.add(m.id) : sel.delete(m.id)); draw(); };
      const bulk = (fn, msg) => { all.filter(m => sel.has(m.id)).forEach(fn); save(); toast(msg); sel.clear(); draw(); };
      $('#bPub', b).onclick = () => bulk(m => m.published = true, 'เผยแพร่รายการที่เลือกแล้ว'); $('#bDraft', b).onclick = () => bulk(m => m.published = false, 'ย้ายเป็นร่างแล้ว');
      $('#bDel', b).onclick = async () => { const n = sel.size; if (await confirmBox('ลบสื่อหลายรายการ', `ต้องการลบสื่อ ${n} รายการที่เลือกหรือไม่ การลบนี้ย้อนกลับไม่ได้`, `ลบ ${n} รายการ`)) { rememberSkip(c, all.filter(m => sel.has(m.id))); D().materials[c.id] = all.filter(m => !sel.has(m.id)); sel.clear(); save(); draw(); toast(`ลบ ${n} รายการแล้ว`); } };
      $$('[data-t]', b).forEach(x => x.onclick = () => { const m = all.find(m => m.id === x.dataset.t); m.published = !m.published; save(); draw(); toast(m.published ? 'เผยแพร่แล้ว' : 'ย้ายเป็นร่าง'); });
      $$('[data-d]', b).forEach(x => x.onclick = async () => { if (await confirmBox('ลบสื่อ', 'ต้องการลบสื่อนี้หรือไม่', 'ลบ')) { rememberSkip(c, all.filter(m => m.id === x.dataset.d)); D().materials[c.id] = all.filter(m => m.id !== x.dataset.d); sel.delete(x.dataset.d); save(); draw(); } });
    };
    const form = (m) => { const isNew = !m; m = m || { id: uid('m'), title: '', cat: 'สไลด์', url: '', published: false, week: '' };
      modal({ title: isNew ? 'เพิ่มสื่อการสอน' : 'แก้ไขสื่อการสอน', body: `<div class="field"><label>ชื่อสื่อ</label><input class="input" id="t" value="${esc(m.title)}"></div><div class="row-2"><div class="field"><label>หมวด</label><select class="input" id="cat">${Object.keys(CAT_IC).map(k => `<option ${k === m.cat ? 'selected' : ''}>${k}</option>`).join('')}</select></div><div class="field"><label>สัปดาห์</label><select class="input" id="wk"><option value="">ไม่ระบุ</option>${D().plan[c.id].map(p => `<option value="${p.week}" ${+m.week === p.week ? 'selected' : ''}>สัปดาห์ ${p.week} · ${esc(p.topic.slice(0, 28))}</option>`).join('')}</select></div></div><div class="row-2"><div class="field"><label>สถานะ</label><select class="input" id="pub"><option value="0">ร่าง</option><option value="1" ${m.published ? 'selected' : ''}>เผยแพร่</option></select></div><div class="field"><label>ลิงก์</label><input class="input" id="u" placeholder="https://" value="${esc(m.url === '#' ? '' : m.url)}"></div></div><div class="field"><label>หรือแนบไฟล์</label><input class="input" type="file" id="mf"></div><div class="help mb">ลิงก์ Google Drive ที่แชร์เป็น “ทุกคนที่มีลิงก์” จะเปิดดูได้ในหน้าเว็บทั้งอาจารย์และนักศึกษา ส่วนไฟล์ที่แนบจะเก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น นักศึกษาเปิดไม่ได้</div><div class="error-text" id="err"></div>`, foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก</button>`,
        onMount: (el, close) => $('#ok', el).onclick = () => { const t = $('#t', el).value.trim(); if (!t) { $('#err', el).textContent = 'กรุณากรอกชื่อสื่อ'; return; } const u = $('#u', el).value.trim(); if (u && !/^https?:\/\//.test(u)) { $('#err', el).textContent = 'ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://'; return; }
          const f = $('#mf', el).files[0]; if (f && window.SC.fileStore) { window.SC.fileStore.put('mat:' + m.id, f).catch(() => toast('เก็บไฟล์ในเครื่องไม่สำเร็จ', 'err')); m.fileName = f.name; } Object.assign(m, { title: t, cat: $('#cat', el).value, week: $('#wk', el).value ? +$('#wk', el).value : '', published: $('#pub', el).value === '1', url: u || (f ? '#file:' + f.name : (m.url && !/^https?:/.test(m.url) ? m.url : (u ? u : '#'))) }); if (isNew) D().materials[c.id].unshift(m); save(); close(); draw(); toast(isNew ? 'เพิ่มสื่อแล้ว' : 'บันทึกแล้ว'); } }); };
    draw();
  }
  function annTab(b, c) {
    const draw = () => { const ns = D().announcements[c.id];
      b.innerHTML = `<div class="grid g3"><section class="card span2"><div class="card-head">${ic('megaphone')}<h3>ประกาศทั้งหมด</h3></div><ul class="list">${ns.map(n => `<li style="align-items:flex-start">${window.SC.dateChip(n.date)}<div class="grow"><div class="t">${esc(n.title)}</div><p class="small muted-text mt-s">${esc(n.body)}</p>${window.SC.annFiles ? window.SC.annFiles(n) : ''}</div>${window.SC.annBadge ? window.SC.annBadge(n) : ''}<button class="icon-btn" data-d="${n.id}" aria-label="ลบ">${ic('trash')}</button></li>`).join('') || '<li class="muted-text">ยังไม่มีประกาศ</li>'}</ul></section>
      <section class="card card-pad"><h3 class="mb">สร้างประกาศ</h3><p class="small muted-text mb">ต้องการแนบไฟล์ ตั้งเวลา หรือส่งหลายวิชา <a href="#" id="fullAnn">เปิดฟอร์มเต็ม</a></p><div class="field"><label>หัวข้อ</label><input class="input" id="t"></div><div class="field"><label>รายละเอียด</label><textarea class="input" id="bd"></textarea></div><div class="row"><button class="btn btn-ghost" id="draft">บันทึกร่าง</button><button class="btn btn-primary" id="pub">เผยแพร่</button></div></section></div>`;
      const add = (p) => { const t = $('#t', b).value.trim(); if (!t) { toast('กรุณากรอกหัวข้อ', 'err'); return; } ns.unshift({ id: uid('n'), title: t, body: $('#bd', b).value, date: today(), published: p }); save(); draw(); toast(p ? 'เผยแพร่ประกาศแล้ว' : 'บันทึกร่างแล้ว'); };
      $('#draft', b).onclick = () => add(false); $('#pub', b).onclick = () => add(true);
      $('#fullAnn', b).onclick = (ev) => { ev.preventDefault(); window.SC.annForm(c.id, null, draw, c.id); };
      $$('[data-d]', b).forEach(x => x.onclick = async () => { if (await confirmBox('ลบประกาศ', 'ต้องการลบประกาศนี้หรือไม่', 'ลบ')) { D().announcements[c.id] = ns.filter(n => n.id !== x.dataset.d); save(); draw(); } });
    }; draw();
  }

  /* ---------------- Attendance ---------------- */
  function attendanceTab(b, c, q) {
    const rounds = () => D().rounds.filter(r => r.courseId === c.id).sort((a, z) => z.open.localeCompare(a.open));
    const drawList = () => {
      const rs = rounds(); const N = D().enroll[c.id].length; const now = nowLocal();
      b.innerHTML = `<section class="card"><div class="toolbar"><h3 class="grow">รอบเช็กชื่อ</h3><button class="btn btn-primary btn-sm" id="new">${ic('plus')}สร้างรอบเช็กชื่อ</button></div><div class="table-wrap"><table class="tbl"><thead><tr><th>ชื่อรอบ</th><th class="c">สัปดาห์</th><th>วันที่</th><th>ช่วงเปิดรับ</th><th>สถานะ</th><th class="num">มา/สาย/ลา</th><th class="num">จัดการ</th></tr></thead><tbody>${rs.map(r => { const v = Object.values(r.records); const cnt = (s) => v.filter(x => x.status === s).length; const open = now >= r.open && now <= r.close; return `<tr><td><a href="#/course/${c.id}/attendance?r=${r.id}"><b style="font-weight:500">${esc(r.name)}</b></a></td><td class="c mono">${r.week}</td><td>${fmtDate(r.date)}</td><td class="mono small">${fmtTime(r.open)} – ${fmtTime(r.close)}</td><td>${open ? '<span class="badge b-ok"><i class="dot"></i>เปิดรับ</span>' : now < r.open ? '<span class="badge b-blue">ยังไม่เปิด</span>' : '<span class="badge b-grey">ปิดแล้ว</span>'}</td><td class="num mono">${cnt('present')}/${cnt('late')}/${cnt('leave')} <span class="muted-text">จาก ${N}</span></td><td class="actions-cell"><a class="btn btn-ghost btn-sm" href="#/course/${c.id}/attendance?r=${r.id}">ดูผล</a><button class="icon-btn" data-qr="${r.id}" title="เปิด QR">${ic('qr')}</button><button class="icon-btn" data-x="${r.id}" title="ขยายเวลา">${ic('clock')}</button><button class="icon-btn" data-d="${r.id}" title="ลบรอบ">${ic('trash')}</button></td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">ยังไม่มีรอบเช็กชื่อ</td></tr>'}</tbody></table></div></section>`;
      $('#new', b).onclick = () => newRound(c, q.w, (r) => { showQR(r); drawList(); });
      $$('[data-qr]', b).forEach(x => x.onclick = () => showQR(rs.find(r => r.id === x.dataset.qr)));
      $$('[data-x]', b).forEach(x => x.onclick = () => { const r = rs.find(r => r.id === x.dataset.x); modal({ title: 'ขยายเวลาเช็กชื่อ', body: `<p class="mb">ปิดรับเดิม ${fmtDT(r.close)}</p><div class="field"><label>ขยายเพิ่ม (นาที)</label><select class="input" id="m"><option>5</option><option selected>10</option><option>15</option><option>30</option></select></div>`, foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">ขยายเวลา</button>`, onMount: (el, close) => $('#ok', el).onclick = () => { const base = new Date(Math.max(new Date(r.close), Date.now())); base.setMinutes(base.getMinutes() + +$('#m', el).value - base.getTimezoneOffset()); r.close = base.toISOString().slice(0, 16); save(); close(); drawList(); toast('ขยายเวลาถึง ' + fmtTime(r.close)); } }); });
      $$('[data-d]', b).forEach(x => x.onclick = async () => { const r = rs.find(r => r.id === x.dataset.d); if (await confirmBox('ลบรอบเช็กชื่อ', `ลบรอบ “${esc(r.name)}” และผลเช็กชื่อ ${Object.keys(r.records).length} รายการ ต้องการลบหรือไม่`, 'ตกลง')) { D().rounds = D().rounds.filter(z => z !== r); save(); drawList(); toast('ลบรอบแล้ว'); } });
      if (q.new) { q.new = null; newRound(c, q.w, (r) => { showQR(r); drawList(); }); }
    };
    const showQR = (r) => qrModal(r.name, `${c.code} กลุ่ม ${c.section} · สัปดาห์ที่ ${r.week} · ${fmtDate(r.date)} · ${fmtTime(r.open)}–${fmtTime(r.close)}`, `#/checkin/${r.id}`);
    if (q.r) drawRound(b, c, D().rounds.find(r => r.id === q.r), showQR); else drawList();
  }
  function newRound(c, w, done) {
    const plan = D().plan[c.id]; const wk = plan.find(p => p.week === +w) || plan.find(p => p.date >= today()) || plan[0];
    modal({ title: 'สร้างรอบเช็กชื่อ', body: `<div class="field"><label>รายวิชา</label><input class="input" value="${esc(c.code)} ${esc(c.name)} · กลุ่ม ${esc(c.section)}" disabled></div><div class="row-2"><div class="field"><label>สัปดาห์ (จากแผนการสอน)</label><select class="input" id="w">${plan.map(p => `<option value="${p.week}" data-d="${p.date}" ${p === wk ? 'selected' : ''}>สัปดาห์ที่ ${p.week} · ${esc(p.topic)}</option>`).join('')}</select></div><div class="field"><label>วันที่</label><input class="input" type="date" id="d" value="${today()}"></div></div><div class="field"><label>ชื่อรอบ</label><input class="input" id="n" value="สัปดาห์ที่ ${wk.week} ช่วงเช้า"></div><div class="field"><label>ช่วงเปิดรับ</label><div class="seg"><button class="on" data-m="now">เปิดทันที</button><button data-m="sched">กำหนดเวลา</button></div></div><div id="mNow" class="field"><label>เปิดรับ (นาที)</label><select class="input" id="min"><option>10</option><option selected>15</option><option>20</option><option>30</option><option>60</option></select></div><div id="mSched" class="row-2 hide"><div class="field"><label>เริ่ม</label><input class="input" type="datetime-local" id="o" value="${nowLocal()}"></div><div class="field"><label>สิ้นสุด</label><input class="input" type="datetime-local" id="cl"></div></div><div class="error-text" id="err"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">${ic('qr')}สร้าง QR</button>`,
      onMount: (el, close) => { let mode = 'now';
        $$('.seg button', el).forEach(x => x.onclick = (e) => { e.preventDefault(); mode = x.dataset.m; $$('.seg button', el).forEach(y => y.classList.toggle('on', y === x)); $('#mNow', el).classList.toggle('hide', mode !== 'now'); $('#mSched', el).classList.toggle('hide', mode === 'now'); });
        $('#w', el).onchange = (e) => { $('#n', el).value = `สัปดาห์ที่ ${e.target.value} ช่วงเช้า`; };
        $('#ok', el).onclick = () => { let open, closeT; if (mode === 'now') { open = nowLocal(); const d = new Date(); d.setMinutes(d.getMinutes() + +$('#min', el).value - d.getTimezoneOffset()); closeT = d.toISOString().slice(0, 16); } else { open = $('#o', el).value; closeT = $('#cl', el).value; if (!open || !closeT || closeT <= open) { $('#err', el).textContent = 'เวลาสิ้นสุดต้องหลังเวลาเริ่ม'; return; } }
          const r = { id: uid('r'), courseId: c.id, week: +$('#w', el).value, date: $('#d', el).value, name: $('#n', el).value.trim() || 'รอบเช็กชื่อ', open, close: closeT, records: {} }; D().rounds.push(r); save(); close(); toast('สร้างรอบเช็กชื่อแล้ว'); done(r); }; } });
  }
  function drawRound(b, c, r, showQR) {
    if (!r) { b.innerHTML = '<div class="card empty">ไม่พบรอบเช็กชื่อ</div>'; return; }
    const draw = () => {
      const studs = courseStudents(c.id); const cnt = (s) => studs.filter(x => (r.records[x.id]?.status || 'absent') === s).length;
      b.innerHTML = `<div class="page-head" style="margin-bottom:16px"><div class="back-title"><a class="back-btn" href="#/course/${c.id}/attendance" aria-label="กลับ">${ic('arrowLeft')}</a><div><h2>${esc(r.name)}</h2><p class="small muted-text">สัปดาห์ที่ ${r.week} · ${fmtDate(r.date)} · เปิดรับ ${fmtTime(r.open)}–${fmtTime(r.close)}</p></div></div><div class="actions"><button class="btn btn-ghost" id="qr">${ic('qr')}เปิด QR</button><button class="btn btn-ghost" data-k="csv">${ic('download')}CSV</button><button class="btn btn-primary" data-k="xls">${ic('download')}Excel</button></div></div>
      <div class="grid g4 stats mb">${[['present', 'มาเรียน'], ['late', 'มาสาย'], ['leave', 'ลา'], ['absent', 'ขาด/ยังไม่เช็ก']].map(([k, l]) => `<div class="card stat"><div class="label"><span class="badge ${STATUS[k][1]}">${l}</span></div><div class="value">${cnt(k)}</div></div>`).join('')}</div>
      <section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>รหัส</th><th>ชื่อ–นามสกุล</th><th>สถานะ</th><th>เวลาเช็กชื่อ</th><th>ผู้เช็กชื่อให้</th><th>เหตุผล</th><th class="num"></th></tr></thead><tbody>${studs.map(s => { const x = r.records[s.id]; const st = STATUS[x?.status || 'absent']; return `<tr><td class="mono">${s.id}</td><td>${esc(s.name)}</td><td><span class="badge ${st[1]}">${st[0]}</span></td><td class="mono small">${x ? fmtTime(x.at) : '–'}</td><td class="small">${x ? (x.by === 'self' ? '<span class="muted-text">นักศึกษาเช็กเอง</span>' : esc(x.by)) : '–'}</td><td class="small">${esc(x?.reason || '–')}</td><td class="num"><button class="btn btn-ghost btn-sm" data-adj="${s.id}">ปรับสถานะ</button></td></tr>`; }).join('')}</tbody></table></div></section>`;
      $('#qr', b).onclick = () => showQR(r);
      $$('[data-k]', b).forEach(x => x.onclick = () => exportRows(`${c.code}-${r.name}`, [['รหัสนักศึกษา', 'ชื่อ-นามสกุล', 'สถานะ', 'เวลาเช็กชื่อ', 'ผู้เช็กชื่อให้', 'เหตุผล'], ...studs.map(s => { const y = r.records[s.id]; return [s.id, s.name, STATUS[y?.status || 'absent'][0], y ? fmtDT(y.at) : '', y ? (y.by === 'self' ? 'นักศึกษา' : y.by) : '', y?.reason || '']; })], x.dataset.k));
      $$('[data-adj]', b).forEach(x => x.onclick = () => { const sid = x.dataset.adj; const cur = r.records[sid];
        modal({ title: 'ปรับผลเช็กชื่อ', body: `<div class="confirm-box"><div class="small muted-text">${sid}</div><div class="big">${esc(sname(sid))}</div><div class="small muted-text">${esc(r.name)}</div></div><div class="field"><label>สถานะ</label><select class="input" id="st">${['present', 'late', 'leave', 'absent'].map(k => `<option value="${k}" ${(cur?.status || 'absent') === k ? 'selected' : ''}>${STATUS[k][0]}</option>`).join('')}</select></div><div class="field"><label>เหตุผล</label><select class="input" id="rs">${REASONS.map(t => `<option ${cur?.reason === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div class="field hide" id="otherF"><label>ระบุเหตุผลอื่น ๆ</label><input class="input" id="oth"></div><div class="error-text" id="err"></div>`,
          foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">บันทึก</button>`,
          onMount: (el, close) => { const t = () => $('#otherF', el).classList.toggle('hide', $('#rs', el).value !== 'อื่น ๆ'); $('#rs', el).onchange = t; t();
            $('#ok', el).onclick = () => { let reason = $('#rs', el).value; if (reason === 'อื่น ๆ') { reason = $('#oth', el).value.trim(); if (!reason) { $('#err', el).textContent = 'กรุณาระบุเหตุผล'; return; } } const st = $('#st', el).value;
              if (st === 'absent') delete r.records[sid]; else r.records[sid] = { status: st, at: cur?.at || new Date().toISOString(), by: me().name, reason }; save(); close(); draw(); toast('บันทึกการปรับสถานะแล้ว'); }; } }); });
    }; draw();
  }

  /* ---------------- Reports ---------------- */
  const GRADES = ['A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F'];
  function reportView(cids, title) {
    const rows = cids.flatMap(id => courseResult(id).map(r => ({ ...r, cid: id })));
    const done = rows.filter(r => r.complete); const inc = rows.length - done.length;
    const dist = Object.fromEntries(GRADES.map(g => [g, done.filter(r => r.grade === g).length]));
    const avg = done.length ? done.reduce((s, r) => s + r.pct, 0) / done.length : 0; const pass = done.filter(r => r.grade !== 'F').length;
    const max = Math.max(1, ...Object.values(dist));
    const GCOL = { A: '#1F7A4D', 'B+': '#2E9460', B: '#4FA66A', 'C+': '#8C7320', C: '#9A5F10', 'D+': '#D46A2C', D: '#C24E2C', F: '#B42318' };
    const gmax = Math.max(4, Math.ceil(max / 4) * 4); const pctOf = (n) => done.length ? (n / done.length * 100).toFixed(1) + '%' : '0%';
    const topG = GRADES.reduce((b, g) => dist[g] > dist[b] ? g : b, 'A'); const hiN = dist.A + dist['B+'] + dist.B; const lowN = dist['D+'] + dist.D + dist.F;
    const comps = cids.length === 1 ? courseAssign(cids[0]) : [];
    const html = `<div class="grid g4 stats mb">${stat('users', 'นักศึกษาทั้งหมด', rows.length, `${cids.length} รายวิชา/กลุ่มเรียน`)}${stat('checkCircle', 'ผู้มีผลครบ', done.length, `ไม่ครบ ${inc} คน (ไม่นำมาคิดเกรด)`, rows.length ? done.length / rows.length * 100 : 0)}${stat('star', 'คะแนนเฉลี่ย', avg.toFixed(1) + '%', 'เฉพาะผู้มีผลครบ', avg)}${stat('award', 'อัตราผ่าน', done.length ? (pass / done.length * 100).toFixed(1) + '%' : '–', `ผ่าน ${pass} จาก ${done.length} คน (เกรด D ขึ้นไป)`, done.length ? pass / done.length * 100 : null)}</div>
      <div class="grid g3 gd-wrap"><section class="card span2 gd-card"><div class="card-head">${ic('chart')}<h3>สัดส่วนเกรด</h3><span class="small muted-text">ฐานคำนวณ: ผู้มีผลครบ ${done.length} คน</span><span class="grow"></span><button class="btn btn-ghost btn-sm" data-rx="png">${ic('download')}PNG</button><button class="btn btn-ghost btn-sm" data-rx="doc">${ic('file')}Word</button><button class="btn btn-ghost btn-sm" data-rx="ppt">${ic('slides')}PowerPoint</button></div><div class="card-pad gd-body"><div class="gd-chart">${[100, 75, 50, 25, 0].map(t => `<div class="gd-grid" style="bottom:${t}%"><span>${Math.round(gmax * t / 100)}</span></div>`).join('')}<div class="gd-bars">${GRADES.map(g => `<div class="gd-bar" title="เกรด ${g}: ${dist[g]} คน"><span class="n">${dist[g]}</span><div class="col" style="height:${dist[g] / gmax * 100}%;background:${GCOL[g]}"></div></div>`).join('')}</div></div><div class="gd-labels">${GRADES.map(g => `<div><b style="color:${GCOL[g]}">${g}</b><span>${pctOf(dist[g])}</span></div>`).join('')}</div>
        <div class="gd-strip" aria-label="สัดส่วนเกรดรวม">${GRADES.filter(g => dist[g]).map(g => `<i style="flex:${dist[g]};background:${GCOL[g]}" title="${g} · ${pctOf(dist[g])}"></i>`).join('') || '<i style="flex:1;background:var(--line)"></i>'}</div>
        <div class="gd-insights"><div><span class="k">เกรดที่พบมากที่สุด</span><span class="v">${done.length ? `<b style="color:${GCOL[topG]}">${topG}</b> · ${dist[topG]} คน` : '–'}</span></div><div><span class="k">ได้ B ขึ้นไป</span><span class="v"><b>${hiN}</b> คน · ${pctOf(hiN)}</span></div><div><span class="k">ควรติดตาม (D+ ลงไป)</span><span class="v"><b class="${lowN ? 'warn-text' : ''}">${lowN}</b> คน · ${pctOf(lowN)}</span></div></div></div></section>
      <section class="card gd-crit"><div class="card-head">${ic('info')}<h3>เกณฑ์และจำนวนตามเกรด</h3></div><div class="card-pad"><div class="gd-rows">${GRADES.map((g, i) => { const gc = cids.length === 1 ? course(cids[0]).gradeCriteria : null; const lo = gc ? (g === 'F' ? 0 : gc[g]) : null; const hi = gc ? (i === 0 ? 100 : gc[GRADES[i - 1]]) : null; return `<div class="gd-row"><span class="gd-chip" style="background:${GCOL[g]}">${g}</span><div class="gd-mid">${gc ? `<div class="gd-range">${i === 0 ? `${lo}% ขึ้นไป` : g === 'F' ? `ต่ำกว่า ${hi}%` : `${lo}% – ต่ำกว่า ${hi}%`}</div>` : ''}<div class="gd-track"><i style="width:${done.length ? dist[g] / done.length * 100 : 0}%;background:${GCOL[g]}"></i></div></div><div class="gd-cnt"><b>${dist[g]}</b><span>${pctOf(dist[g])}</span></div></div>`; }).join('')}</div><p class="gd-note">${ic('info')}คิดจากคะแนนถ่วงน้ำหนักเป็นร้อยละ นับเฉพาะผู้มีคะแนนครบทุกงาน (${done.length} คน)${cids.length > 1 ? ' · ช่วงคะแนนของแต่ละเกรดเป็นไปตามเกณฑ์ของแต่ละรายวิชา' : ''}${inc ? ` · ไม่ครบ ${inc} คนแยกไว้` : ''}</p></div></section></div>
      ${comps.length ? `<section class="card mt"><div class="card-head">${ic('layers')}<h3>องค์ประกอบคะแนนและน้ำหนัก</h3></div><div class="table-wrap"><table class="tbl"><thead><tr><th>งาน</th><th class="num">คะแนนเต็ม</th><th class="num">น้ำหนัก</th><th class="num">ค่าเฉลี่ย</th><th class="num">มีคะแนน</th></tr></thead><tbody>${comps.map(a => { const v = Object.values(D().scores[a.id] || {}).filter(x => x != null); return `<tr><td>${esc(a.title)}</td><td class="num mono">${a.max}</td><td class="num mono">${a.weight}%</td><td class="num mono">${v.length ? (v.reduce((s, x) => s + x, 0) / v.length).toFixed(2) : '–'}</td><td class="num mono">${v.length}/${rows.length}</td></tr>`; }).join('')}</tbody></table></div></section>` : ''}
      <section class="card mt"><div class="card-head">${ic('tasks')}<h3>ตารางสรุปรายบุคคล</h3><button class="btn btn-ghost btn-sm" data-ex="csv">${ic('download')}CSV</button><button class="btn btn-primary btn-sm" data-ex="xls">${ic('download')}Excel</button></div><div class="table-wrap" style="max-height:480px"><table class="tbl"><thead><tr><th>รหัส</th><th>ชื่อ–นามสกุล</th><th>รายวิชา</th><th class="num">ร้อยละ</th><th class="c">เกรด</th></tr></thead><tbody>${rows.map(r => `<tr><td class="mono">${r.s.id}</td><td>${esc(r.s.name)}</td><td class="small">${esc(course(r.cid).code)}</td><td class="num mono">${r.pct.toFixed(1)}</td><td class="c">${r.complete ? `<b>${r.grade}</b>` : '<span class="badge b-warn">ไม่ครบ</span>'}</td></tr>`).join('')}</tbody></table></div></section>`;
    const bind = (root) => { $$('[data-rx]', root).forEach(x => x.onclick = () => window.SC.reportExport?.(x.dataset.rx, { title, cids, rows, done: done.length, inc, dist, avg, pass, comps, GRADES })); $$('[data-ex]', root).forEach(x => x.onclick = () => exportRows('report-' + title, [['รหัส', 'ชื่อ-นามสกุล', 'รายวิชา', 'ร้อยละ', 'เกรด', 'สถานะ'], ...rows.map(r => [r.s.id, r.s.name, course(r.cid).code, +r.pct.toFixed(2), r.grade || '', r.complete ? 'ครบ' : 'คะแนนไม่ครบ']), [], ['สรุป'], ['ฐานคำนวณ (ผู้มีผลครบ)', done.length], ['คะแนนไม่ครบ', inc], ...GRADES.map(g => ['เกรด ' + g, dist[g]]), ['อัตราผ่าน (%)', done.length ? +(pass / done.length * 100).toFixed(2) : '']], x.dataset.ex)); };
    return { html, bind };
  }
  function reportsTab(b, c) { const r = reportView([c.id], c.code); b.innerHTML = r.html; r.bind(b); }

  window.SC.reportView = reportView;
  route('/reports', (v, p, q) => {
    const all = D().courses.filter(c => canAccess(c.id)); const terms = [...new Set(all.map(c => c.term))];
    if (!all.length) { v.innerHTML = pageHead({ eyebrow: 'Reports', title: 'รายงานและสถิติ', sub: 'สัดส่วนเกรด คะแนนเฉลี่ย และอัตราผ่าน (ไม่รวมบัญชีทดสอบ)' }) + `<div class="card empty">${ic('chart')}<h3>ยังไม่มีข้อมูลสำหรับรายงาน</h3><p class="mt-s">เพิ่มรายวิชาและลงคะแนนก่อน แล้วรายงานเกรดจะแสดงที่นี่</p><a class="btn btn-primary mt" href="#/courses">${ic('plus')}ไปที่รายวิชาของฉัน</a></div>`; return; }
    const term = q.t || terms[0]; const cid = q.c || ''; const sec = q.s || '';
    const sel = all.filter(c => c.term === term && (!cid || c.code === cid) && (!sec || c.section === sec));
    const r = reportView(sel.map(c => c.id), term.replace('/', '-'));
    const upd = (k, val) => { const o = { t: term, c: cid, s: sec, [k]: val }; go('/reports?' + new URLSearchParams(Object.entries(o).filter(([, x]) => x))); };
    v.innerHTML = pageHead({ eyebrow: 'Reports', title: 'รายงานและสถิติ', sub: 'สัดส่วนเกรด คะแนนเฉลี่ย และอัตราผ่าน (ไม่รวมบัญชีทดสอบ)' }) + `<section class="card toolbar mb" style="border-radius:var(--radius)"><label class="small muted-text">ภาค/ปีการศึกษา</label><select class="input" id="ft" style="width:auto">${terms.map(t => `<option ${t === term ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><label class="small muted-text">รายวิชา</label><select class="input" id="fc" style="width:auto"><option value="">ทั้งหมด</option>${[...new Set(all.map(c => c.code))].map(x => `<option ${x === cid ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select><label class="small muted-text">กลุ่มเรียน</label><select class="input" id="fs" style="width:auto"><option value="">ทั้งหมด</option>${[...new Set(all.map(c => c.section))].map(x => `<option ${x === sec ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></section>` + (sel.length ? r.html : '<div class="card empty">ไม่พบข้อมูลตามตัวกรอง</div>');
    $('#ft').onchange = (e) => upd('t', e.target.value); $('#fc').onchange = (e) => upd('c', e.target.value); $('#fs').onchange = (e) => upd('s', e.target.value);
    r.bind(v);
  }, { nav: '/reports', crumbs: () => '<b>รายงานและสถิติ</b>' });

  /* ---------------- Settings ---------------- */
  /* ---------- วันและเวลาเรียน: เลือกจำนวนครั้งต่อสัปดาห์ แล้วเลือกวัน + เวลาตามจำนวนครั้ง ---------- */
  const DAYS = [[1, 'จันทร์'], [2, 'อังคาร'], [3, 'พุธ'], [4, 'พฤหัสบดี'], [5, 'ศุกร์'], [6, 'เสาร์'], [0, 'อาทิตย์']];
  const DEF_DAYS = [1, 3, 5, 2, 4, 6, 0];
  // เวลาแบบ 24 ชั่วโมง ทุก 15 นาที (06:00–22:00)
  const timeOpts = (v) => { const ts = []; for (let m = 6 * 60; m <= 22 * 60; m += 15) ts.push(`${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`); if (v && !ts.includes(v)) { ts.push(v); ts.sort(); } return ts.map(t => `<option value="${t}" ${t === v ? 'selected' : ''}>${t} น.</option>`).join(''); };
  const slotRow = (s, i) => `<div class="slot-pick" data-slot><span class="slot-no">ครั้งที่ ${i + 1}</span><select class="input" data-k="day" aria-label="วันเรียน ครั้งที่ ${i + 1}">${DAYS.map(([v, n]) => `<option value="${v}" ${+s.day === v ? 'selected' : ''}>${n}</option>`).join('')}</select><select class="input" data-k="start" aria-label="เวลาเริ่ม">${timeOpts(s.start || '09:00')}</select><span class="slot-dash">–</span><select class="input" data-k="end" aria-label="เวลาสิ้นสุด">${timeOpts(s.end || '12:00')}</select></div>`;
  function slotPicker(slots) {
    slots = slots || []; const n = slots.length;
    return `<div class="field slot-field"><label for="slotN">วันและเวลาเรียน</label><div class="slot-top"><select class="input" id="slotN" style="width:auto">${[0, 1, 2, 3, 4, 5, 6, 7].map(k => `<option value="${k}" ${k === n ? 'selected' : ''}>${k ? `${k} ครั้ง / สัปดาห์` : 'ยังไม่ระบุ'}</option>`).join('')}</select></div><div id="slotBox">${slots.map(slotRow).join('')}</div></div>`;
  }
  function bindSlots(el) {
    const box = el.querySelector('#slotBox'), sel = el.querySelector('#slotN');
    sel.onchange = () => { const cur = readRows(el); const n = +sel.value; const used = new Set(cur.map(x => x.day));
      while (cur.length < n) { const last = cur[cur.length - 1] || {}; const day = DEF_DAYS.find(d => !used.has(d)) ?? 1; used.add(day); cur.push({ day, start: last.start || '09:00', end: last.end || '12:00' }); }
      box.innerHTML = cur.slice(0, n).map(slotRow).join(''); };
  }
  const readRows = (el) => [...el.querySelectorAll('[data-slot]')].map(r => ({ day: +r.querySelector('[data-k=day]').value, start: r.querySelector('[data-k=start]').value, end: r.querySelector('[data-k=end]').value }));
  function readSlots(el, place) {
    const rows = readRows(el);
    for (const [i, s] of rows.entries()) if (!s.start || !s.end || s.end <= s.start) return { err: `ครั้งที่ ${i + 1}: เวลาสิ้นสุดต้องหลังเวลาเริ่ม` };
    const key = rows.map(s => s.day + s.start); if (new Set(key).size !== key.length) return { err: 'มีวันและเวลาเริ่มซ้ำกัน' };
    return { slots: rows.sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7) || a.start.localeCompare(b.start)).map(s => ({ ...s, room: place })) };
  }
  const placeOf = (bld, rm, mode) => [bld && 'อาคาร ' + bld, rm && 'ห้อง ' + rm].filter(Boolean).join(' ') || (mode === 'ออนไลน์' ? 'ออนไลน์' : '');
  const slotText = (slots) => (slots || []).map(s => `${(DAYS.find(d => d[0] === +s.day) || [, ''])[1]} ${s.start}–${s.end}`).join(', ') || 'ยังไม่ระบุ';

  function settingsTab(b, c) {
    b.innerHTML = `<div class="settings-stack"><section class="card card-pad"><h3 class="mb">ข้อมูลรายวิชา</h3><div class="info-grid">
      <div class="field s3"><label>รหัสวิชา</label><input class="input" id="code" value="${esc(c.code)}"></div>
      <div class="field s2"><label>กลุ่มเรียน</label><input class="input" id="sec" value="${esc(c.section)}"></div>
      <div class="field s7"><label>ชื่อวิชา</label><input class="input" id="name" value="${esc(c.name)}"></div>
      <div class="field s2"><label>ภาคการศึกษา</label><input class="input" id="term" value="${esc(c.term)}"></div>
      <div class="field s2"><label>รูปแบบการสอน</label><select class="input" id="mode">${['ออนไซต์', 'ออนไลน์', 'ผสมผสาน'].map(m => `<option ${m === c.mode ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
      <div class="field s2"><label>สถานะ</label><select class="input" id="status">${['เปิดสอน', 'ปิดรายวิชา', 'ร่าง'].map(m => `<option ${m === c.status ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
      <div class="field s2"><label>วันที่เริ่ม</label><input class="input" type="date" id="st" value="${c.start}"></div>
      <div class="field s2"><label>วันที่สิ้นสุด</label><input class="input" type="date" id="en" value="${c.end}"></div>
      <div class="field s1"><label>อาคาร</label><input class="input" id="bld" value="${esc(c.building || '')}" placeholder="เช่น 11"></div>
      <div class="field s1"><label>ห้อง</label><input class="input" id="rm" value="${esc(c.room || '')}" placeholder="1104"></div>
      <div class="s12 slot-cell">${slotPicker(c.slots)}</div>
    </div></section>
      <section class="card card-pad grade-card"><div class="grade-head"><div><h3>เกณฑ์เกรด</h3><p class="small muted-text">คะแนนรวมขั้นต่ำ (ร้อยละ) ที่จะได้แต่ละเกรด</p></div><button class="btn btn-primary" id="save">${ic('check')}บันทึกการตั้งค่า</button></div>
      <div class="grade-tiles">${['A', 'B+', 'B', 'C+', 'C', 'D+', 'D'].map((g, k) => `<label class="grade-tile g${k}"><span class="g-letter">${g}</span><span class="g-input"><span class="g-ge">≥</span><input class="input mono" type="number" min="0" max="100" data-g="${g}" value="${c.gradeCriteria[g]}" aria-label="คะแนนขั้นต่ำเกรด ${g}"><span class="g-pct">%</span></span><span class="g-range small" data-gr="${g}"></span></label>`).join('')}<div class="grade-tile g7"><span class="g-letter">F</span><span class="g-input g-f">ต่ำกว่า <b data-gf>${c.gradeCriteria.D}</b>%</span><span class="g-range small">ไม่ผ่าน</span></div></div>
      <div class="error-text" id="err"></div></section></div>`;
    bindSlots(b);
    { const ord = ['A', 'B+', 'B', 'C+', 'C', 'D+', 'D']; const upd = () => { const v = Object.fromEntries($$('[data-g]', b).map(i => [i.dataset.g, +i.value])); ord.forEach((g, k) => { const hi = k ? v[ord[k - 1]] - 1 : 100; const el = b.querySelector(`[data-gr="${g}"]`); if (el) el.textContent = `${v[g]}–${hi}`; }); const f = b.querySelector('[data-gf]'); if (f) f.textContent = v.D; }; $$('[data-g]', b).forEach(i => i.addEventListener('input', upd)); upd(); }
    $('#save', b).onclick = () => { const gc = {}; $$('[data-g]', b).forEach(i => gc[i.dataset.g] = +i.value); const ord = ['A', 'B+', 'B', 'C+', 'C', 'D+', 'D']; for (let i = 1; i < ord.length; i++) if (gc[ord[i]] >= gc[ord[i - 1]]) { $('#err', b).textContent = `เกณฑ์ ${ord[i]} ต้องต่ำกว่า ${ord[i - 1]}`; return; }
      const nv = { code: $('#code', b).value.trim(), section: $('#sec', b).value.trim(), name: $('#name', b).value.trim(), term: $('#term', b).value.trim(), mode: $('#mode', b).value, start: $('#st', b).value, end: $('#en', b).value, status: $('#status', b).value, building: $('#bld', b).value.trim(), room: $('#rm', b).value.trim(), gradeCriteria: gc };
      const sl = readSlots(b, placeOf(nv.building, nv.room, nv.mode)); if (sl.err) { $('#err', b).textContent = sl.err; toast(sl.err, 'err'); return; }
      const LBL = { code: 'รหัสวิชา', section: 'กลุ่มเรียน', name: 'ชื่อวิชา', term: 'ภาคการศึกษา', mode: 'รูปแบบการสอน', start: 'วันเริ่ม', end: 'วันสิ้นสุด', status: 'สถานะรายวิชา', building: 'อาคาร', room: 'ห้องเรียน' };
      const ch = Object.keys(LBL).filter(k => String(c[k] ?? '') !== String(nv[k] ?? '')).map(k => ({ f: LBL[k], o: c[k] ?? '', n: nv[k] }));
      if (slotText(c.slots) !== slotText(sl.slots)) ch.push({ f: 'วันและเวลาเรียน', o: slotText(c.slots), n: slotText(sl.slots) });
      if (JSON.stringify(c.gradeCriteria) !== JSON.stringify(gc)) ch.push({ f: 'เกณฑ์เกรด', o: Object.entries(c.gradeCriteria).map(([k, v]) => k + ' ' + v).join(', '), n: Object.entries(gc).map(([k, v]) => k + ' ' + v).join(', ') });
      if (!ch.length) { toast('ไม่มีการเปลี่ยนแปลง'); return; }
      (c.history = c.history || []).unshift({ at: new Date().toISOString(), by: window.SC.me().name, changes: ch }); Object.assign(c, nv, { slots: sl.slots }); save(); toast(`บันทึกการตั้งค่าแล้ว (${ch.length} รายการ)`); render(); };
    const hist = c.history || [];
    b.insertAdjacentHTML('beforeend', `<section class="card mt"><div class="card-head">${ic('clock')}<h3>ประวัติการแก้ไขรายวิชา</h3><span class="badge b-grey">${hist.length} ครั้ง</span></div><div class="table-wrap"><table class="tbl"><thead><tr><th>เวลา</th><th>ผู้แก้ไข</th><th>รายการ</th><th>เดิม</th><th>ใหม่</th></tr></thead><tbody>${hist.flatMap(h => h.changes.map((x, i) => `<tr><td class="small mono">${i ? '' : fmtDT(h.at)}</td><td class="small">${i ? '' : esc(h.by)}</td><td>${esc(x.f)}</td><td class="wrap small muted-text">${esc(x.o)}</td><td class="wrap small"><b style="font-weight:500">${esc(x.n)}</b></td></tr>`)).join('') || '<tr><td colspan="5" class="empty">ยังไม่มีการแก้ไข</td></tr>'}</tbody></table></div></section>`);
  }

  window.SC.courseForm = function () {
    modal({ title: 'เพิ่มรายวิชา', body: `<div class="row-2"><div class="field"><label>รหัสวิชา</label><input class="input" id="code"></div><div class="field"><label>กลุ่มเรียน</label><input class="input" id="sec" value="01"></div></div><div class="field"><label>ชื่อวิชา</label><input class="input" id="name"></div><div class="row-2"><div class="field"><label>อาคาร</label><input class="input" id="bld" placeholder="เช่น 11"></div><div class="field"><label>ห้องเรียน</label><input class="input" id="rm" placeholder="เช่น 1104"></div></div><div class="row-2"><div class="field"><label>ภาคการศึกษา</label><input class="input" id="term" value="2/2569"></div><div class="field"><label>รูปแบบ</label><select class="input" id="mode"><option>ออนไซต์</option><option>ออนไลน์</option><option>ผสมผสาน</option></select></div></div>${slotPicker([{ day: 1, start: '09:00', end: '12:00' }])}<div class="row-2"><div class="field"><label for="st">วันเปิดภาค</label><input class="input" type="date" id="st" value="${today()}"></div><div class="field"><label for="en">วันปิดภาค</label><input class="input" type="date" id="en" value="${addDays(today(), 16 * 7)}"></div></div><div class="help">ตารางสอนจะแสดงคาบเรียนเฉพาะช่วงวันเปิดถึงวันปิดภาค</div><div class="error-text" id="err"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">สร้างรายวิชา</button>`,
      onMount: (el, close) => { bindSlots(el); $('#ok', el).onclick = () => { const code = $('#code', el).value.trim(), name = $('#name', el).value.trim(); if (!code || !name) { $('#err', el).textContent = 'กรุณากรอกรหัสและชื่อวิชา'; return; } const st = $('#st', el).value || today(), en = $('#en', el).value || st; if (en < st) { $('#err', el).textContent = 'วันปิดภาคต้องไม่ก่อนวันเปิดภาค'; return; } const bld = $('#bld', el).value.trim(), rm = $('#rm', el).value.trim(); const sl = readSlots(el, placeOf(bld, rm, $('#mode', el).value)); if (sl.err) { $('#err', el).textContent = sl.err; return; } const id = uid('c');
        D().courses.push({ id, code, name, section: $('#sec', el).value, term: $('#term', el).value, mode: $('#mode', el).value, building: bld, room: rm, start: st, end: en, slots: sl.slots, status: 'เปิดสอน', gradeCriteria: { A: 80, 'B+': 75, B: 70, 'C+': 65, C: 60, 'D+': 55, D: 50 }, color: D().courses.length });
        D().enroll[id] = []; D().groups[id] = []; D().plan[id] = []; D().materials[id] = []; D().announcements[id] = []; D().staff.forEach(s => s.courses.push(id)); save(); close(); go('/course/' + id); }; } });
  };
  const addDays = (d, n) => { const x = new Date(d + 'T00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };

  const TAB_FN = { overview, students: studentsTab, plan: planTab, assignments: assignTab, scores: scoresTab, materials: materialsTab, announcements: annTab, attendance: attendanceTab, reports: reportsTab, settings: settingsTab };
  window.SC.STATUS = STATUS; window.SC.courseTabs = TAB_FN; window.SC.courseTabList = TABS; window.SC.canAccess = canAccess;
})();
