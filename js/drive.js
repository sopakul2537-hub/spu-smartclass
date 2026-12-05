/* ลิงก์สื่อการสอนจากโฟลเดอร์ Google Drive (ไม่ต้องอัปโหลดไฟล์เข้าระบบ)
   วิธีหลัก: สคริปต์ Google Apps Script ของอาจารย์เอง (ติดตั้งครั้งเดียว) อ่านรายชื่อไฟล์ในโฟลเดอร์ แล้วส่งลิงก์ของแต่ละไฟล์กลับมา
   วิธีสำรอง: วางลิงก์ไฟล์เอง (บรรทัดละไฟล์) */
(function () {
  const SC = window.SC; const { esc, ic, $, $$, modal, toast } = SC;
  const norm = (s) => String(s || '').normalize('NFC').trim().toLowerCase();
  const stem = (s) => norm(s).replace(/\.[a-z0-9]{2,5}$/, '');
  const folderId = (u) => (String(u).match(/\/folders\/([\w-]{10,})/) || String(u).match(/[?&]id=([\w-]{10,})/) || String(u).match(/^([\w-]{20,})$/) || [])[1] || '';
  const prefs = () => (SC.D().prefs = SC.D().prefs || {});
  const token = () => { const p = prefs(); if (!p.driveToken) { const a = new Uint8Array(18); crypto.getRandomValues(a); p.driveToken = [...a].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 24); SC.save(); } return p.driveToken; };
  const CAT = (n) => /\.(pdf|pptx?|ppsx|key)$/i.test(n) ? 'สไลด์' : /\.(mp4|mov|webm)$/i.test(n) ? 'วิดีโอ' : /\.(docx?|xlsx?|txt)$/i.test(n) ? 'เอกสาร' : 'สไลด์';

  const scriptCode = (t) => `// SPU SmartClass: อ่านรายชื่อไฟล์ในโฟลเดอร์ Google Drive แล้วส่งลิงก์กลับ
const TOKEN = '${t}';
function doGet(e) {
  const out = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  if (e.parameter.token !== TOKEN) return out({ ok: false, error: 'รหัสไม่ถูกต้อง' });
  try {
    const root = DriveApp.getFolderById(e.parameter.folder); const files = [];
    const walk = (f, path) => {
      const it = f.getFiles();
      while (it.hasNext()) { const x = it.next();
        if (e.parameter.share === '1') { try { x.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) {} }
        files.push({ id: x.getId(), name: x.getName(), url: x.getUrl(), mime: x.getMimeType(), path: path }); }
      const sub = f.getFolders(); while (sub.hasNext()) { const s = sub.next(); walk(s, path + s.getName() + '/'); }
    };
    walk(root, '');
    return out({ ok: true, name: root.getName(), files: files });
  } catch (err) { return out({ ok: false, error: String(err) }); }
}`;

  // หาสื่อที่ชื่อตรงกับไฟล์
  function matchOf(mats, name) {
    const n = norm(name), s = stem(name);
    return mats.find(m => norm(m.title) === n || norm(m.fileName) === n) || mats.find(m => stem(m.title) === s || stem(m.fileName) === s) || null;
  }
  function weekOfName(c, name) {
    const n = norm(name); const p = (SC.D().plan[c.id] || []).find(p => norm(p.media).includes(n) || norm(p.media).includes(stem(name)));
    return p ? p.week : '';
  }

  /* ลิงก์ที่ดึงจากโฟลเดอร์ล่าสุดของวิชา ใช้เติมให้สื่อใหม่จากแผนการสอนอัตโนมัติ */
  SC.driveUrlFor = (c, title) => { const f = (c.driveFiles || []); const n = norm(title), s = stem(title); const h = f.find(x => norm(x.name) === n) || f.find(x => stem(x.name) === s); return h ? h.url : ''; };
  /* opts.only: id ของสื่อที่เลือกไว้ (จากการเลือกหลายรายการ) */
  SC.driveLinks = function (c, opts = {}, done) {
    const mats = () => SC.D().materials[c.id] = SC.D().materials[c.id] || [];
    const only = opts.only ? new Set(opts.only) : null;
    let rows = []; // {name, url, path, target: matId | 'new' | ''}
    if (opts.folder) { c.driveFolder = opts.folder; SC.save(); }
    const p = prefs();
    const body = `<div class="seg" role="tablist" id="dmode"><button data-m="paste">คัดลอกจาก Drive มาวาง (ไม่ต้องตั้งค่า)</button><button data-m="auto">ดึงอัตโนมัติจากโฟลเดอร์ (ตั้งค่าครั้งเดียว)</button></div>
      <div id="dAuto" class="mt" hidden>
        <div class="field"><label>ลิงก์โฟลเดอร์รายวิชาใน Google Drive</label><div class="flex"><input class="input" id="dFolder" placeholder="https://drive.google.com/drive/folders/..." value="${esc(opts.folder || c.driveFolder || '')}"><button class="btn btn-primary" id="dFetch">${ic('download')}ดึงรายชื่อไฟล์</button></div></div>
        <label class="tgl small"><input type="checkbox" id="dShare"> ตั้งค่าไฟล์ในโฟลเดอร์ให้ "ทุกคนที่มีลิงก์ดูได้" ด้วย (ให้นักศึกษาเปิดได้)</label>
        <details class="mt" id="dSetup" ${p.driveScript ? '' : 'open'}><summary><b>${p.driveScript ? 'ตั้งค่าการเชื่อม Google Drive (ทำแล้ว)' : 'ตั้งค่าครั้งแรก (ทำครั้งเดียว ประมาณ 3 นาที)'}</b></summary>
          <ol class="small setup-steps"><li>เปิด <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">script.google.com → โครงการใหม่</a> (ใช้บัญชี Google ที่เป็นเจ้าของโฟลเดอร์)</li>
          <li>ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดด้านล่าง <button class="btn btn-ghost btn-sm" id="dCopy">${ic('copy')}คัดลอกโค้ด</button> กดบันทึก</li>
          <li>กด <b>ทำให้ใช้งานได้ (Deploy) → การทำให้ใช้งานได้รายการใหม่</b> เลือกประเภท <b>เว็บแอป</b> ตั้ง "ดำเนินการในฐานะ" = <b>ฉัน</b> และ "ผู้ที่มีสิทธิ์เข้าถึง" = <b>ทุกคน</b> แล้วกดอนุญาตสิทธิ์</li>
          <li>คัดลอก <b>URL ของเว็บแอป</b> (ลงท้ายด้วย /exec) มาวางช่องนี้</li></ol>
          <textarea class="input mono tiny-code" id="dCode" readonly rows="6">${esc(scriptCode(token()))}</textarea>
          <div class="field mt"><label>URL เว็บแอป</label><input class="input" id="dUrl" placeholder="https://script.google.com/macros/s/.../exec" value="${esc(p.driveScript || '')}"></div>
          <p class="small muted-text">สคริปต์ทำงานในบัญชีของอาจารย์เอง และมีรหัสลับเฉพาะ คนที่ไม่มีรหัสจะเรียกดูไม่ได้ ระบบนี้เก็บเฉพาะลิงก์ ไม่ได้เก็บตัวไฟล์</p>
        </details>
      </div>
      <div id="dPaste" class="mt">
        <ol class="small setup-steps"><li>เปิดโฟลเดอร์รายวิชาใน Google Drive ${c.driveFolder ? `(<a href="${esc(c.driveFolder)}" target="_blank" rel="noopener">เปิดโฟลเดอร์</a>)` : ''}</li>
        <li>กด <b>Ctrl+A</b> เพื่อเลือกไฟล์ทั้งหมด (หรือกด Ctrl ค้างแล้วคลิกเลือกเฉพาะไฟล์ที่ต้องการ) แล้วกด <b>Ctrl+C</b></li>
        <li>กลับมาคลิกในกล่องด้านล่าง แล้วกด <b>Ctrl+V</b> ระบบจะอ่านชื่อไฟล์และลิงก์ แล้วจับคู่กับสื่อให้เอง</li></ol>
        <p class="small muted-text">วางลิงก์เองก็ได้ บรรทัดละไฟล์ ใส่ชื่อไฟล์ไว้หน้าลิงก์ เช่น <span class="mono">บทที่ 1.pdf https://drive.google.com/file/d/...</span> ถ้ามีแต่ลิงก์ ระบบจะเรียงให้สื่อที่ยังไม่มีลิงก์ตามลำดับสัปดาห์ แล้วปรับเองได้ในตาราง</p>
        <textarea class="input" id="dText" rows="5" placeholder="คลิกที่นี่แล้วกด Ctrl+V"></textarea>
        <button class="btn btn-soft btn-sm mt" id="dParse">อ่านลิงก์</button>
        <details class="mt" id="dEachBox"><summary><b>หรือวางลิงก์ทีละไฟล์</b> <span class="small muted-text">(ใน Drive คลิกขวาที่ไฟล์ › แชร์ › คัดลอกลิงก์ แล้ววางในช่องของสื่อนั้น)</span></summary><div id="dEach" class="each-list"></div></details>
      </div>
      <p class="small" id="dMsg" role="status"></p>
      <div id="dRes"></div>`;
    modal({ title: 'ลิงก์สื่อการสอนจาก Google Drive', wide: true, body,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="dOk" disabled>บันทึกลิงก์</button>`,
      onMount: (el, close) => {
        const msg = (t, bad) => { const m = $('#dMsg', el); m.textContent = t; m.style.color = bad ? 'var(--bad, #c0392b)' : ''; };
        $$('#dmode button', el).forEach(bt => bt.onclick = () => { $$('#dmode button', el).forEach(x => x.classList.toggle('on', x === bt)); $('#dAuto', el).hidden = bt.dataset.m !== 'auto'; $('#dPaste', el).hidden = bt.dataset.m !== 'paste'; });
        $('#dCopy', el).onclick = async () => { try { await navigator.clipboard.writeText($('#dCode', el).value); toast('คัดลอกโค้ดแล้ว'); } catch (e) { $('#dCode', el).select(); } };
        const ordered = () => mats().map((m, i) => [m, i]).sort((x, y) => ((+x[0].week || 999) - (+y[0].week || 999)) || x[1] - y[1]).map(x => x[0]);
        const eachN = () => $$('[data-lk]', el).filter(x => /^https?:\/\//i.test(x.value.trim())).length;
        const syncOk = () => { const n = rows.filter(r => r.on && r.target).length + eachN(); $('#dOk', el).disabled = !n; $('#dOk', el).textContent = n ? `บันทึกลิงก์ ${n} รายการ` : 'บันทึกลิงก์'; };
        $('#dEach', el).innerHTML = ordered().filter(m => !only || only.has(m.id)).map(m => `<label class="each-row"><span>${m.week ? `<b>สัปดาห์ ${m.week}</b> · ` : ''}${esc(m.title)}</span><input class="input input-sm" data-lk="${m.id}" placeholder="${/^https?:/i.test(m.url || '') ? 'มีลิงก์แล้ว วางใหม่เพื่อเปลี่ยน' : 'วางลิงก์ Drive ของไฟล์นี้'}"></label>`).join('') || '<p class="small muted-text">ยังไม่มีรายการสื่อ</p>';
        $$('[data-lk]', el).forEach((x, i, all) => x.addEventListener('input', () => { syncOk(); if (/^https?:\/\/\S+$/i.test(x.value.trim()) && all[i + 1]) all[i + 1].focus(); }));
        const draw = () => {
          const list = ordered(); const n = rows.filter(r => r.on && r.target).length;
          $('#dRes', el).innerHTML = rows.length ? `<div class="imp-table"><table class="tbl"><thead><tr><th class="chk"><input type="checkbox" id="dAll" ${rows.every(r => r.on) ? 'checked' : ''} aria-label="เลือกทั้งหมด"></th><th>ไฟล์ใน Drive</th><th>ใส่ลิงก์ให้สื่อ</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.on ? '' : 'muted-row'}"><td class="chk"><input type="checkbox" data-on="${i}" ${r.on ? 'checked' : ''} aria-label="เลือก"></td><td class="wrap">${esc(r.path || '')}<b>${esc(r.name)}</b></td><td><select class="input input-sm" data-tg="${i}"><option value="">— ไม่ใช้ —</option><option value="new" ${r.target === 'new' ? 'selected' : ''}>+ เพิ่มเป็นสื่อใหม่</option>${list.map(m => `<option value="${m.id}" ${r.target === m.id ? 'selected' : ''}>${m.week ? 'สัปดาห์ ' + m.week + ' · ' : ''}${esc(m.title)}${/^https?:/i.test(m.url || '') ? ' (มีลิงก์แล้ว)' : ''}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div><p class="small mt">เลือกไว้ <b>${n}</b> ไฟล์</p>` : '';
          syncOk();
          const all = $('#dAll', el); if (all) all.onchange = () => { rows.forEach(r => r.on = all.checked); draw(); };
          $$('[data-on]', el).forEach(x => x.onchange = () => { rows[+x.dataset.on].on = x.checked; draw(); });
          $$('[data-tg]', el).forEach(x => x.onchange = () => { const r = rows[+x.dataset.tg]; r.target = x.value; if (x.value) r.on = true; draw(); });
        };
        const setRows = (files) => {
          const ms = mats().filter(m => !only || only.has(m.id)); const used = new Set();
          rows = files.map(f => { const m = f.name ? matchOf(ms.filter(x => !used.has(x.id)), f.name) : null; if (m) used.add(m.id); return { ...f, target: m ? m.id : '', on: !!m }; });
          // ลิงก์ที่ไม่มีชื่อ: เรียงให้สื่อที่ยังไม่มีลิงก์ตามลำดับสัปดาห์
          const free = ordered().filter(m => (!only || only.has(m.id)) && !used.has(m.id) && !/^https?:/i.test(m.url || ''));
          rows.filter(r => r.noName && !r.target).forEach(r => { const m = free.shift(); if (m) { r.target = m.id; r.on = true; r.name = r.name + ' → ' + m.title; } });
          if (!only) rows.filter(r => !r.target && !r.noName && !/^application\/vnd\.google-apps\.(folder|shortcut)/.test(r.mime || '')).forEach(r => { r.target = 'new'; r.on = false; });
          draw();
        };
        $('#dFetch', el).onclick = async () => {
          const id = folderId($('#dFolder', el).value); const url = $('#dUrl', el).value.trim();
          if (!id) { msg('ลิงก์โฟลเดอร์ไม่ถูกต้อง ให้คัดลอกลิงก์จากแถบที่อยู่ตอนเปิดโฟลเดอร์ใน Drive', true); return; }
          if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/.test(url)) { $('#dSetup', el).open = true; msg('ยังไม่ได้ตั้งค่าการเชื่อม Google Drive ทำตามขั้นตอนด้านล่างครั้งเดียว แล้ววาง URL เว็บแอป', true); $('#dUrl', el).focus(); return; }
          prefs().driveScript = url; c.driveFolder = $('#dFolder', el).value.trim(); SC.save();
          msg('กำลังดึงรายชื่อไฟล์…'); $('#dFetch', el).disabled = true;
          try {
            const r = await fetch(`${url}?folder=${encodeURIComponent(id)}&token=${encodeURIComponent(token())}${$('#dShare', el).checked ? '&share=1' : ''}`).then(r => r.json());
            if (!r.ok) throw new Error(r.error || 'ไม่ทราบสาเหตุ');
            const files = r.files.filter(f => !/^application\/vnd\.google-apps\.(folder|shortcut)$/.test(f.mime)).sort((a, b) => (a.path + a.name).localeCompare(b.path + b.name, 'th', { numeric: true }));
            c.driveFiles = files.map(f => ({ name: f.name, url: f.url })); SC.save();
            setRows(files); const hit = rows.filter(x => x.on).length;
            msg(`พบ ${files.length} ไฟล์ในโฟลเดอร์ “${r.name}” จับคู่กับสื่อที่มีอยู่ได้ ${hit} ไฟล์ ตรวจดูแล้วกดบันทึก`);
          } catch (e) { msg('ดึงรายชื่อไฟล์ไม่สำเร็จ: ' + e.message + ' (ตรวจว่า URL เว็บแอปถูกต้อง ตั้งสิทธิ์เป็น "ทุกคน" และวางโค้ดที่มีรหัสล่าสุด)', true); }
          $('#dFetch', el).disabled = false;
        };
        // วางจาก Google Drive: คลิปบอร์ดแบบ HTML มีลิงก์พร้อมชื่อไฟล์
        $('#dText', el).addEventListener('paste', (e) => {
          const html = e.clipboardData && e.clipboardData.getData('text/html'); if (!html) return;
          const doc = new DOMParser().parseFromString(html, 'text/html'); const seen = new Set(); const lines = [];
          doc.querySelectorAll('a[href]').forEach(a => { const u = a.getAttribute('href'); if (!/^https?:\/\//i.test(u) || seen.has(u)) return; seen.add(u); const t = a.textContent.replace(/\s+/g, ' ').trim(); lines.push((t && t !== u && !/^https?:/i.test(t) ? t + '\t' : '') + u); });
          if (!lines.length) return;
          e.preventDefault(); const ta = $('#dText', el); ta.value = (ta.value.trim() ? ta.value.trim() + '\n' : '') + lines.join('\n'); $('#dParse', el).click();
        });
        $('#dText', el).addEventListener('input', () => { if (/https?:\/\//.test($('#dText', el).value)) { clearTimeout(el._pt); el._pt = setTimeout(() => $('#dParse', el).click(), 400); } });
        $('#dParse', el).onclick = () => {
          const files = []; $('#dText', el).value.split(/\n/).forEach(line => { const m = line.match(/https?:\/\/\S+/); if (!m) return; const name = line.replace(m[0], '').replace(/[\t|,;:]+/g, ' ').trim(); files.push({ name: name || 'ลิงก์ที่ ' + (files.length + 1), noName: !name, url: m[0], path: '' }); });
          if (!files.length) { msg('ไม่พบลิงก์ในข้อความที่วาง', true); return; }
          const named = files.filter(f => !f.noName); if (named.length) { const m = new Map((c.driveFiles || []).map(f => [norm(f.name), f])); named.forEach(f => m.set(norm(f.name), { name: f.name, url: f.url })); c.driveFiles = [...m.values()]; SC.save(); }
          setRows(files); msg(`อ่านได้ ${files.length} ลิงก์ จับคู่กับสื่อได้ ${rows.filter(r => r.on).length} รายการ ตรวจดูแล้วกดบันทึก`);
        };
        $('#dOk', el).onclick = () => {
          let n = 0, add = 0;
          rows.filter(r => r.on && r.target).forEach(r => {
            if (r.target === 'new') { mats().push({ id: SC.uid('m'), title: r.name, cat: CAT(r.name), url: r.url, published: false, week: weekOfName(c, r.name), fromDrive: true }); add++; return; }
            const m = mats().find(x => x.id === r.target); if (m) { m.url = r.url; n++; }
          });
          $$('[data-lk]', el).forEach(x => { const u = x.value.trim(); if (!/^https?:\/\//i.test(u)) return; const m = mats().find(z => z.id === x.dataset.lk); if (m) { m.url = u; n++; } });
          SC.save(); close(); toast(`บันทึกลิงก์ Drive ${n + add} รายการแล้ว${add ? ` (เพิ่มสื่อใหม่ ${add})` : ''}`); done && done();
        };
        $$('#dmode button', el)[p.driveScript ? 1 : 0].click();
        if (opts.autoFetch && p.driveScript && folderId($('#dFolder', el).value)) $('#dFetch', el).click();
      } });
  };
})();
