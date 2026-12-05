/* นำเข้างานและการประเมินจากข้อความที่วาง (คัดลอกจาก Word / Excel / เอกสาร) หรือจากไฟล์ (.xlsx .csv .docx .pdf .txt)
   แสดงตัวอย่างให้ติ๊กเลือกก่อนสร้าง ช่องที่ไม่มีข้อมูลใช้ค่าเริ่มต้นและติดป้าย "รอเติมรายละเอียด" */
(function () {
  const SC = window.SC; const { esc, ic, $, $$, modal, toast } = SC;
  const tidy = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const HEAD = {
    title: /ชื่อ|หัวข้อ|งาน|ภาระงาน|กิจกรรม|รายการ|title|task|assignment/i,
    max: /คะแนนเต็ม|เต็ม|คะแนน|score|point|max/i,
    weight: /น้ำหนัก|ร้อยละ|สัดส่วน|%|weight|percent/i,
    due: /กำหนดส่ง|วันส่ง|ส่งภายใน|วันที่|due|deadline|date|สัปดาห์/i,
    type: /ประเภท|เดี่ยว|กลุ่ม|type/i,
    desc: /รายละเอียด|คำอธิบาย|หมายเหตุ|เกณฑ์|description|detail|note/i,
  };
  const FIELDS = [['', '— ไม่ใช้ —'], ['title', 'ชื่องาน'], ['max', 'คะแนนเต็ม'], ['weight', 'น้ำหนัก (%)'], ['due', 'กำหนดส่ง'], ['type', 'ประเภท'], ['desc', 'รายละเอียด']];
  const TH_MON = { 'ม.ค.': 1, 'ก.พ.': 2, 'มี.ค.': 3, 'เม.ย.': 4, 'พ.ค.': 5, 'มิ.ย.': 6, 'ก.ค.': 7, 'ส.ค.': 8, 'ก.ย.': 9, 'ต.ค.': 10, 'พ.ย.': 11, 'ธ.ค.': 12, 'มกราคม': 1, 'กุมภาพันธ์': 2, 'มีนาคม': 3, 'เมษายน': 4, 'พฤษภาคม': 5, 'มิถุนายน': 6, 'กรกฎาคม': 7, 'สิงหาคม': 8, 'กันยายน': 9, 'ตุลาคม': 10, 'พฤศจิกายน': 11, 'ธันวาคม': 12 };
  const pad = (n) => String(n).padStart(2, '0');
  const yearFix = (y) => { y = +y; if (y < 100) y += y > 50 ? 2500 : 2000; if (y > 2400) y -= 543; return y; };
  function parseDate(s) {
    s = String(s || ''); let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
    m = s.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/); if (m) return `${yearFix(m[3])}-${pad(m[2])}-${pad(m[1])}`;
    m = s.match(/(\d{1,2})\s*(ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม)\s*(\d{2,4})?/);
    if (m) { const y = m[3] ? yearFix(m[3]) : new Date().getFullYear(); return `${y}-${pad(TH_MON[m[2]])}-${pad(m[1])}`; }
    if (/^\d{5}$/.test(s.trim())) { const d = new Date(Date.UTC(1899, 11, 30) + +s * 864e5); return d.toISOString().slice(0, 10); } // เลขวันที่ของ Excel
    return '';
  }
  const num = (s) => { const m = String(s || '').replace(/,/g, '').match(/\d+(\.\d+)?/); return m ? +m[0] : 0; };
  const typeOf = (s) => /กลุ่ม|group|team/i.test(s) ? 'group' : 'individual';
  const modeOf = (t) => /สอบ|exam|quiz|ทดสอบ|เข้าเรียน|การมีส่วนร่วม|จิตพิสัย|participation|attendance/i.test(t) ? 'none' : 'link';

  /* แปลงหนึ่งบรรทัดข้อความ เช่น "1. รายงานกลุ่ม 20 คะแนน (20%) ส่ง 15/10/2569" */
  function fromLine(line) {
    let t = tidy(line).replace(/^([\-•●○▪■◦*–]|\(?\d{1,2}[.)]|[ก-ฮ][.)])\s*/, ''); if (!t) return null;
    const r = { title: '', max: 0, weight: 0, due: '', type: typeOf(t), desc: '' };
    const mx = t.match(/(\d+(?:\.\d+)?)\s*(คะแนน|คะแนนเต็ม|points?|pts?)/i) || t.match(/(?:เต็ม|คะแนนเต็ม)\s*(\d+(?:\.\d+)?)/); if (mx) r.max = +mx[1];
    const wt = t.match(/(\d+(?:\.\d+)?)\s*%/) || t.match(/(?:น้ำหนัก|ร้อยละ)\s*(\d+(?:\.\d+)?)/); if (wt) r.weight = +wt[1];
    r.due = parseDate(t);
    r.title = tidy(t.replace(/[(\[]?\s*\d+(\.\d+)?\s*(คะแนน|คะแนนเต็ม|points?|pts?|%)\s*[)\]]?/gi, '').replace(/(?:เต็ม|คะแนนเต็ม|น้ำหนัก|ร้อยละ)\s*\d+(\.\d+)?/g, '')
      .replace(/(กำหนด)?ส่ง(ภายใน|วันที่)?\s*\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}|\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}|\d{4}-\d{1,2}-\d{1,2}/g, '').replace(/[\s,;:|\-–()]+$/g, '').replace(/^[\s,;:|\-–]+/, ''));
    if (!r.title || r.title.length < 2 || /^\d+$/.test(r.title)) return null;
    return r;
  }

  SC.importAssign = function (c, done) {
    let table = null, map = [], headRow = 0, rows = [];
    const body = `<div class="seg mb" role="tablist" id="iaMode"><button class="on" data-m="paste">วางข้อความ</button><button data-m="file">อัปโหลดไฟล์</button></div>
      <div data-p="paste"><div class="field"><label for="iaText">คัดลอกรายการงานจาก Word, Excel หรือเอกสารใดก็ได้ แล้ววางที่นี่ (บรรทัดละ 1 งาน)</label><textarea class="input" id="iaText" rows="6" placeholder="เช่น&#10;1. รายงานกลุ่ม 20 คะแนน ส่ง 15/10/2569&#10;2. แบบฝึกหัดบทที่ 1 (10%)&#10;3. สอบกลางภาค 30 คะแนน"></textarea></div></div>
      <div data-p="file" hidden><div class="field"><label for="iaFile">เลือกไฟล์แผนชิ้นงาน (.xlsx, .csv, .docx, .pdf, .txt)</label><input class="input" type="file" id="iaFile" accept=".xlsx,.xls,.csv,.txt,.docx,.pdf"></div></div>
      <p class="small" id="iaMsg" role="status"></p><div id="iaMap"></div><div id="iaPv"></div>`;
    modal({ title: 'นำเข้างานและการประเมิน', wide: true, body,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="iaOk" disabled>สร้างงาน</button>`,
      onMount: (el, close) => {
        const msg = (t, bad) => { const m = $('#iaMsg', el); m.textContent = t; m.style.color = bad ? 'var(--bad, #c0392b)' : ''; };
        $$('#iaMode button', el).forEach(bt => bt.onclick = () => { $$('#iaMode button', el).forEach(x => x.classList.toggle('on', x === bt)); $$('[data-p]', el).forEach(p => p.hidden = p.dataset.p !== bt.dataset.m); });
        const drawPv = () => {
          const n = rows.filter(r => r.on).length;
          $('#iaPv', el).innerHTML = rows.length ? `<div class="imp-table"><table class="tbl"><thead><tr><th class="chk"><input type="checkbox" id="iaAll" ${rows.every(r => r.on) ? 'checked' : ''} aria-label="เลือกทั้งหมด"></th><th>ชื่องาน</th><th>ประเภท</th><th>คะแนนเต็ม</th><th>น้ำหนัก %</th><th>กำหนดส่ง</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.on ? '' : 'muted-row'}"><td class="chk"><input type="checkbox" data-on="${i}" ${r.on ? 'checked' : ''} aria-label="เลือก"></td><td><input class="input input-sm" data-f="title" data-i="${i}" value="${esc(r.title)}" style="min-width:220px"></td><td><select class="input input-sm" data-f="type" data-i="${i}"><option value="individual" ${r.type !== 'group' ? 'selected' : ''}>เดี่ยว</option><option value="group" ${r.type === 'group' ? 'selected' : ''}>กลุ่ม</option></select></td><td><input class="input input-sm" type="number" min="0" data-f="max" data-i="${i}" value="${r.max || ''}" placeholder="เว้นได้" style="width:90px"></td><td><input class="input input-sm" type="number" min="0" data-f="weight" data-i="${i}" value="${r.weight || ''}" placeholder="เว้นได้" style="width:90px"></td><td><input class="input input-sm" type="date" data-f="due" data-i="${i}" value="${r.due}"></td></tr>`).join('')}</tbody></table></div><p class="small mt">ช่องที่เว้นไว้ ระบบใส่ค่าเริ่มต้นให้ (คะแนนเต็ม 10, น้ำหนัก 0, กำหนดส่งวันปิดภาค) และติดป้าย <span class="badge b-warn tiny-badge">รอเติมรายละเอียด</span> ไว้ให้กลับมาแก้</p>` : '';
          $('#iaOk', el).disabled = !n; $('#iaOk', el).textContent = n ? `สร้างงาน ${n} รายการ` : 'สร้างงาน';
          const all = $('#iaAll', el); if (all) all.onchange = () => { rows.forEach(r => r.on = all.checked); drawPv(); };
          $$('[data-on]', el).forEach(x => x.onchange = () => { rows[+x.dataset.on].on = x.checked; drawPv(); });
          $$('#iaPv [data-f]', el).forEach(x => x.onchange = () => { const r = rows[+x.dataset.i]; const f = x.dataset.f; r[f] = (f === 'max' || f === 'weight') ? +x.value || 0 : x.value; });
        };
        // ตาราง (Excel / ตารางใน Word): เลือกได้ว่าคอลัมน์ไหนคืออะไร
        const fromTable = () => {
          const data = table.slice(headRow + 1);
          rows = data.map(rw => { const r = { title: '', max: 0, weight: 0, due: '', type: 'individual', desc: '', on: true };
            map.forEach((f, j) => { const v = tidy(rw[j]); if (!f || !v) return; if (f === 'title') r.title = r.title ? r.title + ' ' + v : v; else if (f === 'max' || f === 'weight') r[f] = num(v); else if (f === 'due') r.due = parseDate(v); else if (f === 'type') r.type = typeOf(v); else if (f === 'desc') r.desc = r.desc ? r.desc + '\n' + v : v; });
            if (!r.title) return null; const ln = fromLine(r.title); if (ln) { if (!r.max) r.max = ln.max; if (!r.weight) r.weight = ln.weight; if (!r.due) r.due = ln.due; } return r; }).filter(Boolean)
            .filter(r => !/^(รวม|total|ทั้งหมด)$/i.test(r.title));
          drawPv(); msg(rows.length ? `พบ ${rows.length} งาน ตรวจดู แก้ไข หรือเอาเครื่องหมายออกจากงานที่ไม่ต้องการ แล้วกดสร้างงาน` : 'ไม่พบชื่องานในคอลัมน์ที่เลือก ลองเปลี่ยนคอลัมน์ "ชื่องาน"', !rows.length);
        };
        const drawMap = () => {
          const head = table[headRow] || []; const w = Math.max(...table.slice(0, 30).map(r => r.length));
          $('#iaMap', el).innerHTML = `<div class="imp-map"><div class="field"><label>แถวหัวตาราง</label><select class="input input-sm" id="iaHead">${table.slice(0, 10).map((r, i) => `<option value="${i}" ${i === headRow ? 'selected' : ''}>แถว ${i + 1}: ${esc(r.filter(Boolean).slice(0, 3).join(' | ').slice(0, 50))}</option>`).join('')}</select></div><div class="imp-grid">${Array.from({ length: w }, (_, j) => `<div class="field"><label>${esc(tidy(head[j]) || 'คอลัมน์ ' + (j + 1))}</label><select class="input input-sm" data-col="${j}">${FIELDS.map(([v, t]) => `<option value="${v}" ${map[j] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`).join('')}</div></div>`;
          $('#iaHead', el).onchange = (e) => { headRow = +e.target.value; autoMap(); drawMap(); fromTable(); };
          $$('[data-col]', el).forEach(x => x.onchange = () => { map[+x.dataset.col] = x.value; fromTable(); });
        };
        const autoMap = () => { const head = (table[headRow] || []).map(tidy); const used = new Set(); map = head.map(h => { for (const k of ['max', 'weight', 'due', 'type', 'desc', 'title']) if (!used.has(k) && HEAD[k].test(h)) { if (k === 'title' && /คะแนน|น้ำหนัก/.test(h)) continue; used.add(k); return k; } return ''; });
          if (!used.has('title')) { const j = head.findIndex((h, i) => !map[i] && !/^(ลำดับ|ที่|no\.?|#)$/i.test(h)); if (j >= 0) map[j] = 'title'; } };
        const useTable = (t) => {
          table = t.filter(r => r.some(x => tidy(x))); if (!table.length) { msg('ไม่พบข้อมูล', true); return; }
          headRow = Math.max(0, table.slice(0, 10).findIndex(r => r.some(x => HEAD.title.test(tidy(x))) && r.filter(x => tidy(x)).length >= 2)); autoMap(); drawMap(); fromTable();
        };
        const useLines = (lines) => { table = null; $('#iaMap', el).innerHTML = ''; rows = lines.map(fromLine).filter(Boolean).map(r => ({ ...r, on: true })); drawPv(); msg(rows.length ? `พบ ${rows.length} งาน ตรวจดู แก้ไข หรือเอาเครื่องหมายออกจากงานที่ไม่ต้องการ แล้วกดสร้างงาน` : 'ไม่พบรายการงานในข้อความ', !rows.length); };
        const useText = (text, html) => {
          if (html) { const doc = new DOMParser().parseFromString(html, 'text/html'); const tb = doc.querySelector('table'); if (tb) { useTable([...tb.rows].map(r => [...r.cells].map(c => c.textContent))); return; } }
          const ls = String(text).split(/\r?\n/); if (ls.filter(l => l.includes('\t')).length >= 2) { useTable(ls.map(l => l.split('\t'))); return; }
          useLines(ls);
        };
        const ta = $('#iaText', el);
        ta.addEventListener('paste', (e) => { const cd = e.clipboardData; if (!cd) return; const html = cd.getData('text/html'), text = cd.getData('text/plain'); setTimeout(() => useText(ta.value || text, html), 0); });
        ta.addEventListener('input', () => { clearTimeout(el._t); el._t = setTimeout(() => useText(ta.value, ''), 400); });
        $('#iaFile', el).onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return; msg('กำลังอ่านไฟล์…');
          try {
            if (/\.pdf$/i.test(f.name)) { const ln = await SC.pdfLines(new Uint8Array(await f.arrayBuffer())); if (ln.filter(r => r.length >= 2).length >= 3) useTable(ln); else useLines(ln.map(r => r.join(' '))); }
            else if (/\.docx$/i.test(f.name)) {
              const z = await SC.unzip(new Uint8Array(await f.arrayBuffer())); const xml = new DOMParser().parseFromString(await z.read('word/document.xml'), 'application/xml'); const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
              const pText = (p) => [...p.getElementsByTagNameNS(W, 't')].map(t => t.textContent).join('');
              const tbls = [...xml.getElementsByTagNameNS(W, 'tbl')];
              if (tbls.length) { const big = tbls.sort((a, b) => b.getElementsByTagNameNS(W, 'tr').length - a.getElementsByTagNameNS(W, 'tr').length)[0]; useTable([...big.getElementsByTagNameNS(W, 'tr')].map(tr => [...tr.getElementsByTagNameNS(W, 'tc')].map(tc => [...tc.getElementsByTagNameNS(W, 'p')].map(pText).join(' ')))); }
              else useLines([...xml.getElementsByTagNameNS(W, 'p')].map(pText));
            } else { const t = await SC.readSheet(f); if (t.some(r => r.filter(x => tidy(x)).length >= 2)) useTable(t); else useLines(t.map(r => r.join(' '))); }
          } catch (err) { msg('อ่านไฟล์ไม่ได้: ' + err.message, true); }
        };
        $('#iaOk', el).onclick = () => {
          const pick = rows.filter(r => r.on && tidy(r.title)); let order = SC.courseAssign(c.id).length;
          pick.forEach(r => { const miss = []; if (!(r.max > 0)) miss.push('คะแนนเต็ม'); if (!r.due) miss.push('กำหนดส่ง');
            const a = { id: SC.uid('a'), courseId: c.id, order: order++, title: tidy(r.title), type: r.type || 'individual', max: r.max > 0 ? r.max : 10, weight: r.weight || 0, submitMode: modeOf(r.title), due: r.due || c.end || SC.today(), desc: r.desc || '', allowResubmit: true, files: [] };
            if (miss.length) a.needsInfo = miss;
            SC.D().assignments.push(a); SC.D().subs[a.id] = {}; SC.D().scores[a.id] = {}; SC.D().notes[a.id] = {}; });
          SC.save(); close(); toast(`สร้างงาน ${pick.length} รายการแล้ว${pick.some(r => !(r.max > 0) || !r.due) ? ' งานที่มีป้าย "รอเติมรายละเอียด" กดแก้ไขเพื่อเติมได้' : ''}`); done && done();
        };
      } });
  };
})();
