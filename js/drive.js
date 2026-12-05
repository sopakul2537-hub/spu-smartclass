/* ลิงก์สื่อการสอนจากโฟลเดอร์ Google Drive (ไม่ต้องอัปโหลดไฟล์เข้าระบบ และไม่ต้องตั้งค่าใด ๆ)
   1) วางลิงก์โฟลเดอร์ → แสดงรายชื่อไฟล์ของโฟลเดอร์ (มุมมองฝังของ Google Drive)
   2) คลิกในรายชื่อไฟล์ กด Ctrl+A แล้ว Ctrl+C → กลับมาวาง (Ctrl+V) ระบบอ่านชื่อไฟล์และลิงก์จากข้อความที่คัดลอก แล้วจับคู่กับสื่อตามชื่อไฟล์
   สำรอง: วางลิงก์ทีละไฟล์ในช่องของแต่ละสื่อ */
(function () {
  const SC = window.SC; const { esc, $, $$, modal, toast } = SC;
  const norm = (s) => String(s || '').normalize('NFC').trim().toLowerCase();
  const stem = (s) => norm(s).replace(/\.[a-z0-9]{2,5}$/, '');
  const folderId = (u) => (String(u).match(/\/folders\/([\w-]{10,})/) || String(u).match(/embeddedfolderview\?id=([\w-]{10,})/) || [])[1] || '';
  const isFileLink = (u) => /drive\.google\.com\/(file\/d|open\?id=|uc\?)|docs\.google\.com\/(presentation|document|spreadsheets|forms)\/d\//i.test(u);
  const CAT = (n) => /\.(pdf|pptx?|ppsx|key)$/i.test(n) ? 'สไลด์' : /\.(mp4|mov|webm)$/i.test(n) ? 'วิดีโอ' : /\.(docx?|xlsx?|txt)$/i.test(n) ? 'เอกสาร' : 'สไลด์';

  function matchOf(mats, name) {
    const n = norm(name), s = stem(name);
    return mats.find(m => norm(m.title) === n || norm(m.fileName) === n) || mats.find(m => stem(m.title) === s || stem(m.fileName) === s) || null;
  }
  function weekOfName(c, name) {
    const n = norm(name); const p = (SC.D().plan[c.id] || []).find(p => norm(p.media).includes(n) || norm(p.media).includes(stem(name)));
    return p ? p.week : '';
  }
  /* ลิงก์ที่วางไว้ล่าสุดของวิชา ใช้เติมให้สื่อใหม่จากแผนการสอนอัตโนมัติ */
  SC.driveUrlFor = (c, title) => { const f = (c.driveFiles || []); const n = norm(title), s = stem(title); const h = f.find(x => norm(x.name) === n) || f.find(x => stem(x.name) === s); return h ? h.url : ''; };

  /* อ่านชื่อไฟล์+ลิงก์จากสิ่งที่วาง (HTML ที่คัดลอกจากรายชื่อไฟล์ หรือข้อความบรรทัดละลิงก์) */
  function parseHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html'); const seen = new Set(); const out = [];
    doc.querySelectorAll('a[href]').forEach(a => { const u = a.getAttribute('href'); if (!/^https?:\/\//i.test(u) || !isFileLink(u) || seen.has(u)) return; seen.add(u); const t = a.textContent.replace(/\s+/g, ' ').trim(); out.push({ name: t && !/^https?:/i.test(t) ? t : '', url: u }); });
    return out;
  }
  function parseText(text) {
    const out = []; let prev = '';
    String(text).split(/\r?\n/).forEach(line => { const m = line.match(/https?:\/\/\S+/); if (!m) { if (line.trim()) prev = line.trim(); return; } if (!isFileLink(m[0])) { prev = ''; return; } const own = line.replace(m[0], '').replace(/[\t|,;:()]+/g, ' ').trim(); out.push({ name: own || prev, url: m[0] }); prev = ''; });
    return out;
  }

  /* สร้างแผนการสอนจากสื่อที่มีอยู่แล้ว (สัปดาห์ละรายการ เรียงตามชื่อ) แล้วผูกสื่อเข้ากับสัปดาห์ */
  SC.planFromMaterials = function (c) {
    const plan = (SC.D().plan[c.id] = SC.D().plan[c.id] || []); const ms = (SC.D().materials[c.id] || []).filter(m => !m.planKey).sort((a, b) => String(a.title).localeCompare(String(b.title), 'th', { numeric: true }));
    let last = Math.max(0, ...plan.map(p => +p.week || 0));
    const wkDate = (w) => { if (!c.start) return SC.today(); const d = new Date(c.start + 'T00:00:00'); d.setDate(d.getDate() + 7 * (w - 1)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    ms.forEach(m => { last++; const name = String(m.title).trim(); const pw = { id: SC.uid('w'), week: last, date: wkDate(last), topic: name.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_+/g, ' ').trim(), activity: '', media: (m.cat === 'สไลด์' ? 'สไลด์: ' : '') + name, status: 'วางแผน' }; plan.push(pw); Object.assign(m, { planKey: pw.id + '|' + name, fromPlan: true, week: last }); });
    SC.save(); return ms.length;
  };
  /* opts.only: id ของสื่อที่เลือกไว้ · opts.folder: ลิงก์โฟลเดอร์ที่วางมา */
  SC.driveLinks = function (c, opts = {}, done) {
    const mats = () => SC.D().materials[c.id] = SC.D().materials[c.id] || [];
    const only = opts.only ? new Set(opts.only) : null;
    if (opts.folder && folderId(opts.folder)) { c.driveFolder = opts.folder; SC.save(); }
    let rows = [];
    const body = `<div class="drive-steps">
        <div class="field"><label><b>1.</b> วางลิงก์โฟลเดอร์รายวิชาใน Google Drive</label><input class="input" id="dFolder" placeholder="https://drive.google.com/drive/folders/..." value="${esc(c.driveFolder || '')}"></div>
        <div id="dFrameBox" hidden><p class="small"><b>2.</b> <a href="#" id="dNewTab" target="_blank" rel="noopener"><b>เปิดโฟลเดอร์ใน Google Drive</b></a> (ต้องเข้าสู่ระบบบัญชี Google) คลิกไฟล์แรก แล้วกด <b>Ctrl+A</b> เพื่อเลือกไฟล์ทั้งหมด จากนั้นกด <b>Ctrl+C</b> แล้วกลับมาที่หน้านี้</p></div>
        <div class="field mt"><label><b id="dStep3">2.</b> คลิกในกล่องนี้แล้วกด <b>Ctrl+V</b></label><textarea class="input" id="dText" rows="3" placeholder="คลิกที่นี่แล้วกด Ctrl+V"></textarea></div>
      </div>
      <p class="small" id="dMsg" role="status"></p>
      <div id="dRes"></div>
      <details class="mt" id="dEachBox"><summary><b>หรือวางลิงก์ทีละไฟล์</b> <span class="small muted-text">(ใน Drive คลิกขวาที่ไฟล์ › แชร์ › คัดลอกลิงก์ แล้ววางในช่องของสื่อนั้น)</span></summary><div id="dEach" class="each-list"></div></details>`;
    modal({ title: 'ลิงก์สไลด์จาก Google Drive', wide: true, body,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="dOk" disabled>บันทึกลิงก์</button>`,
      onMount: (el, close) => {
        const msg = (t, bad) => { const m = $('#dMsg', el); m.textContent = t; m.style.color = bad ? 'var(--bad, #c0392b)' : ''; };
        const ordered = () => mats().map((m, i) => [m, i]).sort((x, y) => ((+x[0].week || 999) - (+y[0].week || 999)) || x[1] - y[1]).map(x => x[0]);
        const eachN = () => $$('[data-lk]', el).filter(x => /^https?:\/\//i.test(x.value.trim())).length;
        const syncOk = () => { const n = rows.filter(r => r.on && r.target).length + eachN(); $('#dOk', el).disabled = !n; $('#dOk', el).textContent = n ? `บันทึกลิงก์ ${n} รายการ` : 'บันทึกลิงก์'; };
        $('#dEach', el).innerHTML = ordered().filter(m => !only || only.has(m.id)).map(m => `<label class="each-row"><span>${m.week ? `<b>สัปดาห์ ${m.week}</b> · ` : ''}${esc(m.title)}</span><input class="input input-sm" data-lk="${m.id}" placeholder="${/^https?:/i.test(m.url || '') ? 'มีลิงก์แล้ว วางใหม่เพื่อเปลี่ยน' : 'วางลิงก์ Drive ของไฟล์นี้'}"></label>`).join('') || '<p class="small muted-text">ยังไม่มีรายการสื่อ</p>';
        $$('[data-lk]', el).forEach((x, i, all) => x.addEventListener('input', () => { syncOk(); if (/^https?:\/\/\S+$/i.test(x.value.trim()) && all[i + 1]) all[i + 1].focus(); }));
        // โฟลเดอร์ → แสดงรายชื่อไฟล์
        const showFolder = () => { const v = $('#dFolder', el).value.trim(); const id = folderId(v); $('#dFrameBox', el).hidden = !id; $('#dStep3', el).textContent = id ? '3.' : '2.';
          if (!id) return; $('#dNewTab', el).href = `https://drive.google.com/drive/folders/${encodeURIComponent(id)}`;
          if (c.driveFolder !== v) { c.driveFolder = v; SC.save(); }
          if (!rows.length) msg('ต่อไป: เปิดโฟลเดอร์ใน Drive เลือกไฟล์ทั้งหมด (Ctrl+A) กด Ctrl+C แล้วกลับมากด Ctrl+V ในกล่องข้อ 3'); };
        $('#dFolder', el).addEventListener('input', () => { showFolder(); const v = $('#dFolder', el).value.trim(); if (v && !folderId(v)) msg(isFileLink(v) ? 'นี่เป็นลิงก์ของไฟล์ ไม่ใช่โฟลเดอร์ ให้วางในกล่องด้านล่าง หรือในช่องของสื่อนั้นแทน' : 'ลิงก์โฟลเดอร์ต้องขึ้นต้นด้วย https://drive.google.com/drive/folders/', true); else msg(''); });
        const draw = () => {
          const list = ordered();
          $('#dRes', el).innerHTML = rows.length ? `<div class="imp-table"><table class="tbl"><thead><tr><th class="chk"><input type="checkbox" id="dAll" ${rows.every(r => r.on) ? 'checked' : ''} aria-label="เลือกทั้งหมด"></th><th>ไฟล์ใน Drive</th><th>ใส่ลิงก์ให้สื่อ</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.on ? '' : 'muted-row'}"><td class="chk"><input type="checkbox" data-on="${i}" ${r.on ? 'checked' : ''} aria-label="เลือก"></td><td class="wrap"><b>${esc(r.name || 'ลิงก์ที่ ' + (i + 1))}</b></td><td><select class="input input-sm" data-tg="${i}"><option value="">— ไม่ใช้ —</option><option value="plan" ${r.target === 'plan' ? 'selected' : ''}>+ สร้างสัปดาห์ใหม่ในแผนการสอน</option><option value="new" ${r.target === 'new' ? 'selected' : ''}>+ เพิ่มเป็นสื่อ (ไม่ใส่ในแผน)</option>${list.map(m => `<option value="${m.id}" ${r.target === m.id ? 'selected' : ''}>${m.week ? 'สัปดาห์ ' + m.week + ' · ' : ''}${esc(m.title)}${/^https?:/i.test(m.url || '') ? ' (มีลิงก์แล้ว)' : ''}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>` : '';
          syncOk();
          const all = $('#dAll', el); if (all) all.onchange = () => { rows.forEach(r => r.on = all.checked); draw(); };
          $$('[data-on]', el).forEach(x => x.onchange = () => { rows[+x.dataset.on].on = x.checked; draw(); });
          $$('[data-tg]', el).forEach(x => x.onchange = () => { const r = rows[+x.dataset.tg]; r.target = x.value; if (x.value) r.on = true; draw(); });
        };
        const useFiles = (files) => {
          const ms = mats().filter(m => !only || only.has(m.id)); const used = new Set();
          const toPlan = opts.fromPlan || !(SC.D().plan[c.id] || []).length;
          rows = files.map(f => { const m = f.name ? matchOf(ms.filter(x => !used.has(x.id)), f.name) : null; if (m) used.add(m.id);
            // สื่อที่มีอยู่แล้วแต่ยังไม่อยู่ในแผนการสอน → สร้างสัปดาห์ให้ แล้วผูกสื่อเดิมเข้ากับสัปดาห์นั้น (ไม่สร้างซ้ำ)
            if (m && toPlan && !m.planKey && !only) return { ...f, target: 'plan', existing: m.id, on: true };
            return { ...f, target: m ? m.id : (f.name && !only ? (toPlan ? 'plan' : 'new') : ''), on: !!m || (!!f.name && !only && toPlan) }; });
          rows.sort((a, b) => (a.target === 'plan') - (b.target === 'plan') || String(a.name).localeCompare(String(b.name), 'th', { numeric: true }));
          const named = files.filter(f => f.name); if (named.length) { const mp = new Map((c.driveFiles || []).map(f => [norm(f.name), f])); named.forEach(f => mp.set(norm(f.name), { name: f.name, url: f.url })); c.driveFiles = [...mp.values()]; SC.save(); }
          const hit = rows.filter(r => r.on && r.target !== 'plan').length, np = rows.filter(r => r.on && r.target === 'plan').length;
          msg(`อ่านได้ ${files.length} ไฟล์${hit ? ` จับคู่กับสื่อที่มีอยู่ได้ ${hit} รายการ` : ''}${np ? ` จะสร้างสัปดาห์ใหม่ในแผนการสอน ${np} สัปดาห์ (สัปดาห์ละไฟล์ เรียงตามชื่อไฟล์)` : ''} ตรวจดูแล้วกดบันทึก`);
          draw();
        };
        const handle = (html, text) => {
          let files = html ? parseHtml(html) : []; if (!files.length) files = parseText(text);
          if (files.length) { useFiles(files); return; }
          if (folderId(text)) { $('#dFolder', el).value = text.trim(); showFolder(); $('#dText', el).value = ''; msg('นี่เป็นลิงก์โฟลเดอร์ ระบบใส่ไว้ในข้อ 1 ให้แล้ว ต่อไปกด "เปิดโฟลเดอร์ใน Google Drive" เลือกไฟล์ทั้งหมด (Ctrl+A) กด Ctrl+C แล้วกลับมาวางในกล่องนี้'); return; }
          msg('ไม่พบลิงก์ไฟล์ในสิ่งที่วาง ให้เลือกไฟล์ในหน้า Google Drive (Ctrl+A) แล้วกด Ctrl+C ก่อนกลับมาวาง', true);
        };
        const ta = $('#dText', el);
        ta.addEventListener('paste', (e) => { const cd = e.clipboardData; if (!cd) return; e.preventDefault(); const html = cd.getData('text/html'), text = cd.getData('text/plain'); ta.value = text.slice(0, 4000); handle(html, text); });
        ta.addEventListener('drop', (e) => { const dt = e.dataTransfer; if (!dt) return; e.preventDefault(); handle(dt.getData('text/html'), dt.getData('text/uri-list') || dt.getData('text/plain')); });
        $('#dOk', el).onclick = () => {
          let n = 0, add = 0, wk = 0;
          const plan = (SC.D().plan[c.id] = SC.D().plan[c.id] || []); let last = Math.max(0, ...plan.map(p => +p.week || 0));
          const wkDate = (w) => { if (!c.start) return SC.today(); const d = new Date(c.start + 'T00:00:00'); d.setDate(d.getDate() + 7 * (w - 1)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
          rows.filter(r => r.on && r.target === 'plan').sort((a, b) => String(a.name).localeCompare(String(b.name), 'th', { numeric: true })).forEach(r => {
            last++; wk++; const topic = String(r.name).replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').trim();
            const pw = { id: SC.uid('w'), week: last, date: wkDate(last), topic, activity: '', media: 'สไลด์: ' + r.name, status: 'วางแผน' }; plan.push(pw);
            const ex = r.existing && mats().find(x => x.id === r.existing); if (ex) Object.assign(ex, { planKey: pw.id + '|' + r.name, fromPlan: true, week: last, url: r.url || ex.url, fileKey: ex.fileKey || c.id + '|' + r.name });
          });
          if (wk && SC.syncPlanMaterials) SC.syncPlanMaterials(c);
          rows.filter(r => r.on && r.target && r.target !== 'plan').forEach(r => {
            if (r.target === 'new') { mats().push({ id: SC.uid('m'), title: r.name || 'ไฟล์จาก Drive', cat: CAT(r.name), url: r.url, published: false, week: weekOfName(c, r.name), fromDrive: true }); add++; return; }
            const m = mats().find(x => x.id === r.target); if (m) { m.url = r.url; n++; }
          });
          $$('[data-lk]', el).forEach(x => { const u = x.value.trim(); if (!/^https?:\/\//i.test(u)) return; const m = mats().find(z => z.id === x.dataset.lk); if (m) { m.url = u; n++; } });
          SC.save(); close(); toast(wk ? `สร้างแผนการสอน ${wk} สัปดาห์ พร้อมลิงก์สไลด์แล้ว${n + add ? ` · ใส่ลิงก์ให้สื่อเดิม ${n + add} รายการ` : ''}` : `บันทึกลิงก์ Drive ${n + add} รายการแล้ว${add ? ` (เพิ่มสื่อใหม่ ${add})` : ''}`); done && done();
        };
        showFolder();
      } });
  };
})();
