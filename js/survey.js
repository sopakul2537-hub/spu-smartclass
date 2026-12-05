/* แบบฟอร์มสำรวจ: หน้าสร้าง หน้าตอบ และหน้าสรุปผล */
(function () {
  const { ic, $, $$, esc, fmtDT, uid, nowLocal, toast, modal, confirmBox, qrModal, exportRows, D, route, go, pageHead, save } = window.SC;

  /* ---------- ประเภทคำถาม ---------- */
  const TYPES = [
    ['short', 'ข้อความสั้น', 'edit'], ['long', 'ข้อความยาว', 'file'], ['single', 'เลือกหนึ่งคำตอบ', 'checkCircle'], ['multi', 'เลือกหลายคำตอบ', 'tasks'],
    ['dropdown', 'ดรอปดาวน์', 'layers'], ['rating', 'ระดับคะแนน (สเกล)', 'star'], ['matrix', 'ตารางประเมิน (หลายข้อย่อย)', 'clipboard'],
    ['number', 'ตัวเลข', 'chart'], ['email', 'อีเมล', 'megaphone'], ['date', 'วันที่', 'calendar'], ['time', 'เวลา', 'clock'], ['section', 'หัวข้อส่วน', 'pin'],
  ];
  const TN = Object.fromEntries(TYPES.map(([k, t]) => [k, t]));
  const hasOpts = (t) => ['single', 'multi', 'dropdown'].includes(t);
  const LEVELS = {
    sat: ['มากที่สุด', 'มาก', 'ปานกลาง', 'น้อย', 'น้อยที่สุด'],
    agree: ['เห็นด้วยอย่างยิ่ง', 'เห็นด้วย', 'ไม่แน่ใจ', 'ไม่เห็นด้วย', 'ไม่เห็นด้วยอย่างยิ่ง'],
    freq: ['ทุกครั้ง', 'บ่อย', 'บางครั้ง', 'นาน ๆ ครั้ง', 'ไม่เคย'],
  };
  const THEMES = { navy: ['#12305A', '#2563C9'], teal: ['#0B3D4A', '#0E7C86'], green: ['#123826', '#2F7D4F'], purple: ['#241B5C', '#5B4BC4'], rose: ['#5A1230', '#C2285F'], orange: ['#5A2412', '#D2691E'] };
  const themeOf = (f) => THEMES[f.theme] || THEMES.navy;
  const band = (f) => `linear-gradient(135deg,${themeOf(f)[0]},${themeOf(f)[1]})`;
  const OTHER = 'อื่น ๆ';
  const blankQ = (type) => {
    const q = { id: uid('q'), type, q: '', required: type !== 'section' && type !== 'long' };
    if (hasOpts(type)) q.options = ['ตัวเลือก 1', 'ตัวเลือก 2'];
    if (type === 'rating') Object.assign(q, { max: 5, lo: 'น้อยที่สุด', hi: 'มากที่สุด' });
    if (type === 'matrix') Object.assign(q, { rows: ['ข้อย่อยที่ 1', 'ข้อย่อยที่ 2'], cols: LEVELS.sat.slice() });
    if (type === 'section') q.q = 'ส่วนที่ ';
    return q;
  };
  const TEMPLATES = {
    course: ['แบบประเมินความพึงพอใจต่อรายวิชา', 'ขอความร่วมมือนักศึกษาตอบตามความเป็นจริง ผลการประเมินใช้เพื่อปรับปรุงการเรียนการสอนเท่านั้น', [
      { type: 'section', q: 'ตอนที่ 1 ความพึงพอใจต่อการจัดการเรียนการสอน' },
      { type: 'matrix', q: 'โปรดประเมินในแต่ละด้าน', rows: ['ผู้สอนชี้แจงวัตถุประสงค์และเกณฑ์การวัดผลชัดเจน', 'เนื้อหาเหมาะสมและทันสมัย', 'กิจกรรมการเรียนช่วยให้เข้าใจเนื้อหา', 'สื่อการสอนเหมาะสม', 'ผู้สอนเปิดโอกาสให้ซักถามและแสดงความคิดเห็น'], cols: LEVELS.sat.slice(), required: true },
      { type: 'rating', q: 'ความพึงพอใจโดยรวมต่อรายวิชา', max: 5, lo: 'น้อยที่สุด', hi: 'มากที่สุด', required: true },
      { type: 'section', q: 'ตอนที่ 2 ข้อเสนอแนะ' },
      { type: 'long', q: 'สิ่งที่ชอบในรายวิชานี้', required: false },
      { type: 'long', q: 'สิ่งที่ควรปรับปรุง', required: false }]],
    event: ['แบบประเมินโครงการ / กิจกรรม', 'แบบประเมินหลังเข้าร่วมกิจกรรม ใช้เวลาประมาณ 2 นาที', [
      { type: 'single', q: 'สถานะผู้ตอบ', options: ['นักศึกษา', 'อาจารย์', 'บุคลากร', 'บุคคลภายนอก'], required: true },
      { type: 'matrix', q: 'ความพึงพอใจต่อการจัดกิจกรรม', rows: ['ความเหมาะสมของวันและเวลา', 'สถานที่และสิ่งอำนวยความสะดวก', 'ความรู้ความสามารถของวิทยากร', 'ประโยชน์ที่ได้รับจากกิจกรรม'], cols: LEVELS.sat.slice(), required: true },
      { type: 'rating', q: 'ความเป็นไปได้ที่จะแนะนำกิจกรรมนี้ให้ผู้อื่น', max: 10, lo: 'ไม่แนะนำ', hi: 'แนะนำอย่างยิ่ง', required: true },
      { type: 'long', q: 'ข้อเสนอแนะเพิ่มเติม', required: false }]],
    opinion: ['แบบสำรวจความคิดเห็น', '', [
      { type: 'multi', q: 'หัวข้อที่สนใจ (เลือกได้มากกว่าหนึ่งข้อ)', options: ['การตลาดดิจิทัล', 'การเงินส่วนบุคคล', 'การเป็นผู้ประกอบการ', 'ทักษะการนำเสนอ'], allowOther: true, required: true },
      { type: 'dropdown', q: 'ช่วงเวลาที่สะดวก', options: ['เช้า', 'บ่าย', 'เย็น', 'วันหยุดสุดสัปดาห์'], required: true },
      { type: 'short', q: 'ข้อเสนอแนะสั้น ๆ', required: false }]],
  };

  /* ---------- หน้าสร้างแบบสำรวจ ---------- */
  route('/forms/:id', (v, { id }) => {
    const f = D().forms.find(x => x.id === id); if (!f) { v.innerHTML = '<div class="card empty">ไม่พบแบบสำรวจ</div>'; return; }
    if (f.quiz) { location.replace(`#/quizzes?sub=${f.open || f.responses.length ? 'rooms' : 'create'}&e=${f.id}`); return; }
    let focus = null; let timer = 0;
    const later = () => { clearTimeout(timer); timer = setTimeout(() => { save(); stamp(); }, 400); };
    const stamp = () => { const s = $('#svSaved'); if (s) s.innerHTML = `${ic('check')}บันทึกอัตโนมัติแล้ว`; };
    const head = () => pageHead({ title: 'แก้ไขแบบสำรวจ', back: '/forms', actions: `<span class="sv-saved small" id="svSaved">${ic('check')}บันทึกอัตโนมัติ</span><a class="btn btn-ghost" href="#/forms/${f.id}/results">${ic('chart')}ผลลัพธ์ (${f.responses.length})</a><a class="btn btn-ghost" href="#/f/${f.id}" target="_blank">${ic('eye')}ดูตัวอย่าง</a><button class="btn btn-primary" id="share">${ic('qr')}แชร์</button>` });
    const optRow = (q, i, o) => `<div class="sv-opt"><span class="sv-mark ${q.type}">${q.type === 'dropdown' ? i + 1 + '.' : ''}</span><input class="input" data-opt="${i}" value="${esc(o)}" placeholder="ตัวเลือก ${i + 1}"><button type="button" class="icon-btn" data-optdel="${i}" title="ลบตัวเลือก" ${q.options.length <= 1 ? 'disabled' : ''}>${ic('x')}</button></div>`;
    const bodyOf = (q) => {
      if (q.type === 'section') return '';
      if (hasOpts(q.type)) return `<div class="sv-opts">${q.options.map((o, i) => optRow(q, i, o)).join('')}${q.allowOther ? `<div class="sv-opt other"><span class="sv-mark ${q.type}"></span><span class="sv-other">${OTHER} (ผู้ตอบพิมพ์เอง)</span><button type="button" class="icon-btn" data-nother title="เอาออก">${ic('x')}</button></div>` : ''}<div class="sv-optadd"><button type="button" class="btn btn-ghost btn-sm" data-optadd>${ic('plus')}เพิ่มตัวเลือก</button>${q.type !== 'dropdown' && !q.allowOther ? `<button type="button" class="btn btn-ghost btn-sm" data-other>เพิ่ม "${OTHER}"</button>` : ''}<button type="button" class="btn btn-ghost btn-sm" data-bulk>${ic('clipboard')}วางหลายตัวเลือก</button></div></div>`;
      if (q.type === 'rating') { const n = q.max || 5; return `<div class="sv-scale-cfg"><label class="small">ระดับ<select class="input input-sm" data-k="max">${[5, 7, 10].map(k => `<option ${n === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label><label class="small">คำกำกับ 1<input class="input input-sm" data-k="lo" value="${esc(q.lo || '')}" placeholder="เช่น น้อยที่สุด"></label><label class="small">คำกำกับ ${n}<input class="input input-sm" data-k="hi" value="${esc(q.hi || '')}" placeholder="เช่น มากที่สุด"></label></div><div class="sv-scale preview"><span class="lo">${esc(q.lo || '')}</span>${Array.from({ length: n }, (_, i) => `<span class="dot">${i + 1}</span>`).join('')}<span class="hi">${esc(q.hi || '')}</span></div>`; }
      if (q.type === 'matrix') return `<div class="sv-matrix-cfg"><div class="field"><label>ข้อย่อย (บรรทัดละหนึ่งข้อ)</label><textarea class="input" data-k="rows" rows="${Math.max(3, q.rows.length + 1)}">${esc(q.rows.join('\n'))}</textarea></div><div class="field"><label>ระดับคำตอบ (เรียงจากคะแนนสูงไปต่ำ บรรทัดละหนึ่งระดับ)</label><textarea class="input" data-k="cols" rows="${Math.max(3, q.cols.length)}">${esc(q.cols.join('\n'))}</textarea><div class="sv-presets small">ใช้ชุดสำเร็จ: <button type="button" class="link-btn" data-preset="sat">ความพึงพอใจ 5 ระดับ</button><button type="button" class="link-btn" data-preset="agree">ความคิดเห็น 5 ระดับ</button><button type="button" class="link-btn" data-preset="freq">ความถี่ 5 ระดับ</button></div></div></div>`;
      const ph = { short: 'คำตอบสั้น', long: 'คำตอบยาว', number: 'ตัวเลข', email: 'name@example.com', date: 'วว/ดด/ปปปป', time: '--:-- น.' }[q.type];
      return `<div class="sv-ph">${esc(ph || '')}</div>`;
    };
    const card = (q, i, num) => q.type === 'section'
      ? `<section class="sv-q sv-sec ${focus === q.id ? 'on' : ''}" data-q="${i}"><div class="sv-sec-tag">${ic('pin')}หัวข้อส่วน</div><input class="input sv-qtitle" data-k="q" value="${esc(q.q)}" placeholder="ชื่อส่วน เช่น ตอนที่ 1 ข้อมูลทั่วไป"><input class="input sv-help" data-k="help" value="${esc(q.help || '')}" placeholder="คำอธิบายของส่วนนี้ (ไม่บังคับ)">${foot(q, i, true)}</section>`
      : `<section class="sv-q ${focus === q.id ? 'on' : ''}" data-q="${i}"><div class="sv-qhead"><span class="sv-num">${num}</span><input class="input sv-qtitle" data-k="q" value="${esc(q.q)}" placeholder="พิมพ์คำถาม"><select class="input sv-type" data-k="type">${TYPES.filter(t => t[0] !== 'section').map(([k, t]) => `<option value="${k}" ${q.type === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div><input class="input sv-help" data-k="help" value="${esc(q.help || '')}" placeholder="คำอธิบายเพิ่มเติม (ไม่บังคับ)">${bodyOf(q)}${foot(q, i)}</section>`;
    const foot = (q, i, sec) => `<div class="sv-qfoot">${sec ? '' : `<label class="sv-switch"><input type="checkbox" data-k="required" ${q.required ? 'checked' : ''}><i></i>จำเป็นต้องตอบ</label>`}<span class="grow"></span><button type="button" class="icon-btn" data-up="${i}" title="เลื่อนขึ้น" ${i ? '' : 'disabled'}>↑</button><button type="button" class="icon-btn" data-down="${i}" title="เลื่อนลง" ${i < f.questions.length - 1 ? '' : 'disabled'}>↓</button><button type="button" class="icon-btn" data-dup="${i}" title="ทำสำเนา">${ic('copy')}</button><button type="button" class="icon-btn" data-del="${i}" title="ลบ">${ic('trash')}</button></div>`;
    const addMenu = (where) => `<div class="sv-add" data-where="${where}">${TYPES.map(([k, t, icn]) => `<button type="button" class="sv-add-btn" data-add="${k}">${ic(icn)}<span>${t}</span></button>`).join('')}</div>`;
    const draw = () => {
      head(); let num = 0;
      v.innerHTML = `<div class="sv-wrap"><div class="sv-main">
        <section class="sv-head-card"><div class="sv-band" style="background:${band(f)}"></div><div class="sv-head-in"><input class="input sv-title" id="svTitle" value="${esc(f.title)}" placeholder="ชื่อแบบสำรวจ"><textarea class="input sv-desc" id="svDesc" rows="2" placeholder="คำอธิบายแบบสำรวจ เช่น วัตถุประสงค์ ระยะเวลาที่ใช้ตอบ">${esc(f.desc || '')}</textarea></div></section>
        ${f.questions.map((q, i) => card(q, i, q.type === 'section' ? 0 : ++num)).join('')}
        ${f.questions.length ? '' : `<div class="card card-pad sv-empty"><h3>เริ่มต้นแบบสำรวจ</h3><p class="small muted-text mt-s">เลือกประเภทคำถามด้านล่าง หรือเริ่มจากแม่แบบที่แผงด้านขวา</p></div>`}
        <section class="card card-pad sv-addbox"><h4>${ic('plus')}เพิ่มคำถาม</h4>${addMenu('end')}</section>
      </div>
      <aside class="sv-side">
        <section class="card card-pad"><h4>สถานะ</h4><label class="sv-switch big"><input type="checkbox" id="svOpen" ${f.open ? 'checked' : ''}><i></i><span>${f.open ? 'เปิดรับคำตอบ' : 'ปิดรับคำตอบ'}</span></label>
          <div class="field mt"><label for="svClose">ปิดรับอัตโนมัติ (ไม่บังคับ)</label><input class="input" type="datetime-local" id="svClose" value="${esc(f.closeAt || '')}"></div>
          <label class="sv-switch"><input type="checkbox" id="svOnce" ${f.once ? 'checked' : ''}><i></i>ตอบได้ครั้งเดียวต่อเครื่อง</label></section>
        <section class="card card-pad"><h4>ธีมสี</h4><div class="sv-themes">${Object.entries(THEMES).map(([k, [a, b]]) => `<button type="button" class="sv-theme ${(f.theme || 'navy') === k ? 'on' : ''}" data-theme="${k}" style="background:linear-gradient(135deg,${a},${b})" aria-label="ธีม ${k}"></button>`).join('')}</div></section>
        <section class="card card-pad"><h4>ข้อความหลังส่งคำตอบ</h4><textarea class="input" id="svThanks" rows="2" placeholder="ขอบคุณสำหรับคำตอบ">${esc(f.thanks || '')}</textarea></section>
        <section class="card card-pad"><h4>เริ่มจากแม่แบบ</h4><div class="sv-tpls">${Object.entries(TEMPLATES).map(([k, [t]]) => `<button type="button" class="sv-tpl" data-tpl="${k}">${ic('form')}<span>${esc(t)}</span></button>`).join('')}</div><p class="small muted-text mt-s">คำถามจากแม่แบบจะต่อท้ายคำถามเดิม แก้ไขได้ทุกข้อ</p></section>
      </aside></div>`;
      bind();
    };
    const bind = () => {
      $('#share').onclick = () => { if (!f.open) toast('แบบสำรวจยังปิดรับคำตอบ เปิดสถานะที่แผงด้านขวาก่อนแชร์', 'err'); qrModal(f.title, 'แบบสำรวจ', '#/f/' + f.id); };
      $('#svTitle').oninput = (e) => { f.title = e.target.value; later(); };
      $('#svDesc').oninput = (e) => { f.desc = e.target.value; later(); };
      $('#svThanks').oninput = (e) => { f.thanks = e.target.value; later(); };
      $('#svClose').onchange = (e) => { f.closeAt = e.target.value; save(); stamp(); };
      $('#svOnce').onchange = (e) => { f.once = e.target.checked; save(); stamp(); };
      $('#svOpen').onchange = (e) => { f.open = e.target.checked; save(); draw(); toast(f.open ? 'เปิดรับคำตอบแล้ว' : 'ปิดรับคำตอบแล้ว'); };
      $$('[data-theme]', v).forEach(b => b.onclick = () => { f.theme = b.dataset.theme; save(); draw(); });
      $$('[data-tpl]', v).forEach(b => b.onclick = () => { const [t, d, qs] = TEMPLATES[b.dataset.tpl]; if (!f.questions.length || (f.questions.length === 1 && /^คำถามที่ 1$/.test(f.questions[0].q))) { f.questions = []; if (/ใหม่$/.test(f.title)) f.title = t; if (!f.desc) f.desc = d; }
        qs.forEach(x => f.questions.push({ ...blankQ(x.type), ...JSON.parse(JSON.stringify(x)), id: uid('q') })); save(); draw(); toast('เพิ่มคำถามจากแม่แบบแล้ว'); });
      $$('[data-add]', v).forEach(b => b.onclick = () => { const q = blankQ(b.dataset.add); f.questions.push(q); focus = q.id; save(); draw(); const el = v.querySelector(`[data-q="${f.questions.length - 1}"] .sv-qtitle`); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus(); el.select(); } });
      $$('[data-q]', v).forEach(sec => { const i = +sec.dataset.q; const q = f.questions[i];
        sec.addEventListener('focusin', () => { if (focus !== q.id) { focus = q.id; $$('.sv-q.on', v).forEach(x => x.classList.remove('on')); sec.classList.add('on'); } });
        $$('[data-k]', sec).forEach(inp => { const k = inp.dataset.k;
          const apply = () => { let val = inp.type === 'checkbox' ? inp.checked : inp.value;
            if (k === 'rows' || k === 'cols') val = val.split('\n').map(s => s.trim()).filter(Boolean);
            if (k === 'max') val = +val; q[k] = val; };
          if (['type', 'max', 'required'].includes(k)) inp.onchange = () => { apply(); if (k === 'type') { const nq = blankQ(q.type); ['options', 'max', 'lo', 'hi', 'rows', 'cols'].forEach(p => { if (q[p] == null && nq[p] != null) q[p] = nq[p]; }); } save(); if (k !== 'required') draw(); else stamp(); };
          else inp.oninput = () => { apply(); later(); if (k === 'lo' || k === 'hi') { const p = sec.querySelector('.sv-scale .' + k); if (p) p.textContent = inp.value; } }; });
        $$('[data-opt]', sec).forEach(inp => inp.oninput = () => { q.options[+inp.dataset.opt] = inp.value; later(); });
        $$('[data-opt]', sec).forEach(inp => inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); q.options.splice(+inp.dataset.opt + 1, 0, ''); save(); draw(); const n = v.querySelector(`[data-q="${i}"] [data-opt="${+inp.dataset.opt + 1}"]`); n && n.focus(); } });
        $$('[data-optdel]', sec).forEach(b => b.onclick = () => { q.options.splice(+b.dataset.optdel, 1); save(); draw(); });
        const add = $('[data-optadd]', sec); if (add) add.onclick = () => { q.options.push(`ตัวเลือก ${q.options.length + 1}`); save(); draw(); const n = v.querySelector(`[data-q="${i}"] [data-opt="${q.options.length - 1}"]`); if (n) { n.focus(); n.select(); } };
        const oth = $('[data-other]', sec); if (oth) oth.onclick = () => { q.allowOther = true; save(); draw(); };
        const no = $('[data-nother]', sec); if (no) no.onclick = () => { q.allowOther = false; save(); draw(); };
        const bulk = $('[data-bulk]', sec); if (bulk) bulk.onclick = () => modal({ title: 'วางหลายตัวเลือก', body: `<p class="small muted-text mb">วางรายการตัวเลือก บรรทัดละหนึ่งตัวเลือก ระบบจะแทนที่ตัวเลือกเดิมทั้งหมด</p><textarea class="input" id="bk" rows="8">${esc(q.options.join('\n'))}</textarea>`, foot: '<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="ok">ใช้ตัวเลือกนี้</button>',
          onMount: (el, close) => $('#ok', el).onclick = () => { const xs = $('#bk', el).value.split('\n').map(s => s.replace(/^\s*([-•*]|\d+[.)]|[ก-ฮ][.)])\s*/, '').trim()).filter(Boolean); if (!xs.length) return; q.options = [...new Set(xs)]; save(); close(); draw(); } });
        $$('[data-preset]', sec).forEach(b => b.onclick = () => { q.cols = LEVELS[b.dataset.preset].slice(); save(); draw(); });
      });
      $$('[data-up]', v).forEach(b => b.onclick = () => { const i = +b.dataset.up; [f.questions[i - 1], f.questions[i]] = [f.questions[i], f.questions[i - 1]]; save(); draw(); });
      $$('[data-down]', v).forEach(b => b.onclick = () => { const i = +b.dataset.down; [f.questions[i + 1], f.questions[i]] = [f.questions[i], f.questions[i + 1]]; save(); draw(); });
      $$('[data-dup]', v).forEach(b => b.onclick = () => { const i = +b.dataset.dup; const c = { ...JSON.parse(JSON.stringify(f.questions[i])), id: uid('q') }; f.questions.splice(i + 1, 0, c); focus = c.id; save(); draw(); });
      $$('[data-del]', v).forEach(b => b.onclick = async () => { const i = +b.dataset.del; const q = f.questions[i]; const n = f.responses.filter(r => r.answers && r.answers[q.id] != null && r.answers[q.id] !== '').length;
        if (n && !(await confirmBox('ลบคำถาม', `คำถามนี้มีคำตอบแล้ว ${n} รายการ คำตอบของข้อนี้จะไม่แสดงในผลลัพธ์อีก`, 'ลบ'))) return; f.questions.splice(i, 1); save(); draw(); });
    };
    draw();
  }, { nav: '/forms', crumbs: () => '<a href="#/forms">แบบฟอร์มสำรวจ</a> / <b>แก้ไข</b>' });

  /* ---------- สรุปผล ---------- */
  const ansText = (q, a) => { if (a == null || a === '') return ''; if (q.type === 'matrix') return (q.rows || []).map((r, i) => a[i] ? `${r}: ${a[i]}` : '').filter(Boolean).join(' | '); return [].concat(a).join(', '); };
  const pct = (n, t) => t ? Math.round(n / t * 100) : 0;
  const bars = (opts, vals, f, total) => opts.map((o, i) => `<div class="sv-bar"><div class="top"><span>${esc(o)}</span><b class="mono">${vals[i]} <span class="muted-text">(${pct(vals[i], total)}%)</span></b></div><div class="progress"><i style="width:${pct(vals[i], total)}%;background:${band(f)}"></i></div></div>`).join('');
  function summary(f, q, R) {
    const vals = R.map(r => (r.answers || {})[q.id]).filter(x => x != null && x !== '' && !(Array.isArray(x) && !x.length));
    const n = vals.length; const head = `<div class="sv-rhead"><span class="badge b-grey">${TN[q.type] || q.type}</span><span class="small muted-text">ตอบ ${n} จาก ${R.length} คน</span></div><h3>${esc(q.q)}</h3>`;
    if (hasOpts(q.type)) { const flat = vals.flat(); const opts = [...(q.options || [])]; const others = flat.filter(x => !opts.includes(x));
      const cnt = opts.map(o => flat.filter(x => x === o).length); if (others.length) { opts.push(OTHER); cnt.push(others.length); }
      return head + bars(opts, cnt, f, n) + (others.length ? `<details class="mt-s small"><summary>คำตอบ "${OTHER}" (${others.length})</summary><ul class="list">${others.map(x => `<li>${esc(String(x).replace(/^อื่น ๆ:\s*/, ''))}</li>`).join('')}</ul></details>` : ''); }
    if (q.type === 'rating') { const m = q.max || 5; const nums = vals.map(Number).filter(x => x >= 1); const avg = nums.length ? nums.reduce((s, x) => s + x, 0) / nums.length : 0;
      return head + `<div class="sv-avg"><b>${avg.toFixed(2)}</b><span>/ ${m} คะแนนเฉลี่ย</span></div>` + bars(Array.from({ length: m }, (_, i) => String(m - i) + (m - i === m && q.hi ? ` · ${q.hi}` : m - i === 1 && q.lo ? ` · ${q.lo}` : '')), Array.from({ length: m }, (_, i) => nums.filter(x => x === m - i).length), f, nums.length); }
    if (q.type === 'matrix') { const cols = q.cols || []; const k = cols.length;
      const rows = (q.rows || []).map((r, i) => { const xs = vals.map(a => a[i]).filter(Boolean); const sc = xs.map(x => k - cols.indexOf(x)).filter(x => x <= k); const avg = sc.length ? sc.reduce((s, x) => s + x, 0) / sc.length : 0; return { r, xs, avg }; });
      const all = rows.filter(x => x.xs.length); const tot = all.length ? all.reduce((s, x) => s + x.avg, 0) / all.length : 0;
      const lvl = (a) => k ? cols[Math.min(k - 1, Math.max(0, Math.round(k - a)))] : '';
      return head + `<div class="table-wrap"><table class="tbl sv-mtbl"><thead><tr><th>ข้อย่อย</th>${cols.map(c => `<th class="num">${esc(c)}</th>`).join('')}<th class="num">ค่าเฉลี่ย</th><th>ระดับ</th></tr></thead><tbody>${rows.map(x => `<tr><td class="wrap">${esc(x.r)}</td>${cols.map(c => { const m = x.xs.filter(y => y === c).length; return `<td class="num mono">${m ? `${m}<span class="muted-text small"> (${pct(m, x.xs.length)}%)</span>` : '<span class="muted-text">–</span>'}</td>`; }).join('')}<td class="num mono"><b>${x.xs.length ? x.avg.toFixed(2) : '–'}</b></td><td class="small">${x.xs.length ? esc(lvl(x.avg)) : '–'}</td></tr>`).join('')}</tbody><tfoot><tr><td><b>ภาพรวม</b></td>${cols.map(() => '<td></td>').join('')}<td class="num mono"><b>${all.length ? tot.toFixed(2) : '–'}</b></td><td class="small"><b>${all.length ? esc(lvl(tot)) : '–'}</b></td></tr></tfoot></table></div><p class="small muted-text mt-s">คิดคะแนน ${cols.map((c, i) => `${esc(c)} = ${k - i}`).join(' · ')}</p>`; }
    if (q.type === 'number' && n) { const nums = vals.map(Number).filter(x => !isNaN(x)); const avg = nums.reduce((s, x) => s + x, 0) / (nums.length || 1);
      return head + `<div class="sv-avg"><b>${avg.toFixed(2)}</b><span>ค่าเฉลี่ย · ต่ำสุด ${Math.min(...nums)} · สูงสุด ${Math.max(...nums)}</span></div>`; }
    return head + (n ? `<ul class="sv-texts">${vals.map(x => `<li>${esc(String(x))}</li>`).join('')}</ul>` : '<p class="small muted-text">ยังไม่มีคำตอบ</p>');
  }
  route('/forms/:id/results', (v, { id }, qs) => {
    const f = D().forms.find(x => x.id === id); if (!f) { v.innerHTML = '<div class="card empty">ไม่พบแบบสำรวจ</div>'; return; }
    if (f.quiz) { location.replace(`#/quizzes?sub=rooms&e=${f.id}`); return; }
    const tab = (qs && qs.tab) || 'sum';
    const draw = () => {
      const Q = f.questions.filter(q => q.type !== 'section'); const R = f.responses;
      const cols = Q.flatMap(q => q.type === 'matrix' ? (q.rows || []).map((r, i) => [q, i, `${q.q} [${r}]`]) : [[q, null, q.q]]);
      const cell = (r, [q, i]) => { const a = (r.answers || {})[q.id]; return i == null ? ansText(q, a) : (a && a[i]) || ''; };
      const last = R.length ? R.map(r => r.at).sort().pop() : '';
      pageHead({ title: f.title, back: '/forms', actions: `<a class="btn btn-ghost" href="#/forms/${f.id}">${ic('edit')}แก้ไขแบบสำรวจ</a><button class="btn btn-ghost" data-k="csv">${ic('download')}CSV</button><button class="btn btn-primary" data-k="xls">${ic('download')}Excel</button>` });
      v.innerHTML = `<div class="sv-res-band" style="background:${band(f)}"><div><h2>${esc(f.title)}</h2>${f.desc ? `<p>${esc(f.desc)}</p>` : ''}</div><span class="badge ${f.open ? 'b-ok' : 'b-grey'}">${f.open ? 'เปิดรับคำตอบ' : 'ปิดรับคำตอบ'}</span></div>
        <div class="grid g3 mb">${[['จำนวนผู้ตอบ', R.length + ' คน'], ['คำตอบล่าสุด', last ? fmtDT(last) : '–'], ['จำนวนคำถาม', Q.length + ' ข้อ']].map(([l, x]) => `<div class="card stat"><div class="label">${l}</div><div class="value" style="font-size:22px">${x}</div></div>`).join('')}</div>
        <div class="flex mb"><div class="seg"><a class="btn btn-sm ${tab === 'sum' ? 'btn-primary' : 'btn-ghost'}" style="border:0" href="#/forms/${f.id}/results?tab=sum">${ic('chart')}สรุปผล</a><a class="btn btn-sm ${tab === 'each' ? 'btn-primary' : 'btn-ghost'}" style="border:0" href="#/forms/${f.id}/results?tab=each">${ic('users')}คำตอบรายคน (${R.length})</a></div></div>
        ${!R.length ? `<div class="card empty">${ic('form')}<p>ยังไม่มีคำตอบ</p><p class="small muted-text">กดแชร์ที่หน้าแก้ไข แล้วส่งลิงก์หรือ QR ให้ผู้ตอบ</p></div>`
        : tab === 'each' ? `<section class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>#</th><th>เวลา</th>${cols.map(c => `<th>${esc(c[2])}</th>`).join('')}<th class="num">จัดการ</th></tr></thead><tbody>${R.map((r, k) => `<tr><td class="mono muted-text">${k + 1}</td><td class="small mono">${fmtDT(r.at)}</td>${cols.map(c => `<td class="small wrap">${esc(cell(r, c)) || '<span class="muted-text">–</span>'}</td>`).join('')}<td class="num"><button class="icon-btn" data-rd="${k}" title="ลบคำตอบนี้">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div></section>`
        : `<div class="sv-results">${f.questions.map(q => q.type === 'section' ? `<h3 class="sv-res-sec">${esc(q.q)}</h3>` : `<section class="card card-pad sv-res ${q.type === 'matrix' ? 'wide' : ''}">${summary(f, q, R)}</section>`).join('')}</div>`}`;
      $$('[data-k]').forEach(b => b.onclick = () => exportRows('survey-' + f.title, [['เวลา', ...cols.map(c => c[2])], ...R.map(r => [fmtDT(r.at), ...cols.map(c => cell(r, c))])], b.dataset.k));
      $$('[data-rd]', v).forEach(b => b.onclick = async () => { if (await confirmBox('ลบคำตอบ', 'ต้องการลบคำตอบนี้หรือไม่', 'ลบ')) { f.responses.splice(+b.dataset.rd, 1); save(); draw(); } });
    };
    draw();
  }, { nav: '/forms', crumbs: () => '<a href="#/forms">แบบฟอร์มสำรวจ</a> / <b>ผลลัพธ์</b>' });

  /* ---------- หน้าตอบแบบสำรวจ (สาธารณะ) ---------- */
  route('/f/:id', (root, { id }) => {
    const f = D().forms.find(x => x.id === id);
    if (f && f.quiz) return window.SC.quizRoom(root, f);
    const shell = (inner) => `<div class="public sv-public"><div class="brand"><div class="brand-mark">SPU</div><div><div class="brand-name">SmartClass</div><div class="brand-sub">Sripatum University</div></div></div><div class="sv-paper">${inner}</div></div>`;
    const top = f ? `<div class="sv-ptop" style="background:${band(f)}"><h1>${esc(f.title)}</h1>${f.desc ? `<p>${esc(f.desc)}</p>` : ''}</div>` : '';
    if (!f) { root.innerHTML = shell(`<div class="sv-pcard"><div class="empty">ลิงก์นี้ไม่ถูกต้อง</div></div>`); return; }
    const closed = !f.open || (f.closeAt && nowLocal() > f.closeAt);
    if (closed) { root.innerHTML = shell(top + `<div class="sv-pcard"><div class="empty">${ic('lock')}<h3>แบบสำรวจนี้ปิดรับคำตอบแล้ว</h3>${f.closeAt ? `<p class="small muted-text mt-s">ปิดรับเมื่อ ${fmtDT(f.closeAt)}</p>` : ''}</div></div>`); return; }
    const doneKey = 'spu-sc-f-' + f.id;
    if (f.once && localStorage.getItem(doneKey)) { root.innerHTML = shell(top + `<div class="sv-pcard"><div class="success"><div class="ring">${ic('check')}</div><h3>คุณตอบแบบสำรวจนี้แล้ว</h3><p class="muted-text mt-s">แบบสำรวจนี้ตอบได้ครั้งเดียวต่อเครื่อง</p></div></div>`); return; }
    const req = (q) => q.required ? '<span class="sv-req">*</span>' : '';
    const field = (q) => { const n = `name="${q.id}"`;
      if (q.type === 'section') return `<div class="sv-psec" style="border-color:${themeOf(f)[1]}"><h2>${esc(q.q)}</h2>${q.help ? `<p>${esc(q.help)}</p>` : ''}</div>`;
      let inp = '';
      if (q.type === 'single' || q.type === 'multi') { const t = q.type === 'multi' ? 'checkbox' : 'radio'; inp = `<div class="sv-choices">${(q.options || []).map(o => `<label class="sv-choice"><input type="${t}" ${n} value="${esc(o)}"><span>${esc(o)}</span></label>`).join('')}${q.allowOther ? `<label class="sv-choice other"><input type="${t}" ${n} value="__other"><span>${OTHER}</span><input class="input input-sm" data-other="${q.id}" placeholder="โปรดระบุ"></label>` : ''}</div>`; }
      else if (q.type === 'dropdown') inp = `<select class="input" ${n}><option value="">— เลือก —</option>${(q.options || []).map(o => `<option>${esc(o)}</option>`).join('')}</select>`;
      else if (q.type === 'rating') { const m = q.max || 5; inp = `<div class="sv-scale ${m > 7 ? 'ten' : ''}">${q.lo ? `<span class="lo">${esc(q.lo)}</span>` : ''}${Array.from({ length: m }, (_, i) => `<label class="dot"><input type="radio" ${n} value="${i + 1}"><span>${i + 1}</span></label>`).join('')}${q.hi ? `<span class="hi">${esc(q.hi)}</span>` : ''}</div>`; }
      else if (q.type === 'matrix') inp = `<div class="sv-grid"><table><thead><tr><th></th>${(q.cols || []).map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${(q.rows || []).map((r, i) => `<tr data-row="${i}"><th>${esc(r)}</th>${(q.cols || []).map(c => `<td data-c="${esc(c)}"><label><input type="radio" name="${q.id}__${i}" value="${esc(c)}"><span class="sr">${esc(c)}</span></label></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      else inp = { short: `<input class="input" ${n} placeholder="คำตอบของคุณ">`, long: `<textarea class="input" ${n} rows="3" placeholder="คำตอบของคุณ"></textarea>`, email: `<input class="input" type="email" ${n} placeholder="name@example.com">`, number: `<input class="input" type="number" ${n}>`, date: `<input class="input" type="date" ${n}>`, time: `<input class="input" type="time" ${n}>` }[q.type] || '';
      return `<div class="sv-pq" data-qid="${q.id}"><div class="sv-plabel">${esc(q.q)}${req(q)}</div>${q.help ? `<div class="sv-phelp">${esc(q.help)}</div>` : ''}${inp}<div class="error-text"></div></div>`; };
    const Q = f.questions.filter(q => q.type !== 'section');
    root.innerHTML = shell(top + `<div class="sv-progress"><i id="svBar" style="background:${band(f)}"></i></div><form id="pf" class="sv-pcard" novalidate><p class="small muted-text sv-req-note"><span class="sv-req">*</span> จำเป็นต้องตอบ</p>${f.questions.map(field).join('')}<button class="btn btn-primary btn-lg sv-submit" style="background:${band(f)}">ส่งคำตอบ</button></form>`);
    const read = (q, fd) => {
      if (q.type === 'matrix') { const o = {}; (q.rows || []).forEach((r, i) => { const x = fd.get(`${q.id}__${i}`); if (x) o[i] = x; }); return Object.keys(o).length ? o : null; }
      let val = q.type === 'multi' ? fd.getAll(q.id) : fd.get(q.id);
      const oth = () => { const t = ($(`[data-other="${q.id}"]`) || {}).value || ''; return t.trim() ? `${OTHER}: ${t.trim()}` : OTHER; };
      if (q.type === 'multi') val = val.map(x => x === '__other' ? oth() : x); else if (val === '__other') val = oth();
      if (q.type === 'rating' && val) val = +val; return val; };
    const empty = (q, val) => val == null || val === '' || (Array.isArray(val) && !val.length) || (q.type === 'matrix' && Object.keys(val).length < (q.rows || []).length);
    const prog = () => { const fd = new FormData($('#pf')); const done = Q.filter(q => !empty(q, read(q, fd))).length; $('#svBar').style.width = (Q.length ? done / Q.length * 100 : 0) + '%'; };
    const clr = (e) => { const b = e.target.closest('.sv-pq'); if (b && b.classList.contains('bad')) { b.classList.remove('bad'); b.querySelector('.error-text').textContent = ''; } prog(); };
    $('#pf').addEventListener('change', clr); $('#pf').addEventListener('input', clr);
    $$('[data-other]').forEach(inp => inp.addEventListener('input', () => { const box = inp.closest('.sv-choice').querySelector('input[type="radio"],input[type="checkbox"]'); if (inp.value && !box.checked) { box.checked = true; prog(); } }));
    $('#pf').onsubmit = (e) => { e.preventDefault(); const fd = new FormData(e.target); const ans = {}; let bad = false;
      for (const q of Q) { const val = read(q, fd); const box = $(`[data-qid="${q.id}"] .error-text`); box.textContent = ''; $(`[data-qid="${q.id}"]`).classList.remove('bad');
        if (q.required && empty(q, val)) { box.textContent = q.type === 'matrix' ? 'กรุณาตอบให้ครบทุกข้อย่อย' : 'กรุณาตอบคำถามนี้'; bad = true; }
        else if (q.type === 'email' && !empty(q, val) && !/^\S+@\S+\.\S+$/.test(val)) { box.textContent = 'รูปแบบอีเมลไม่ถูกต้อง'; bad = true; }
        if (box.textContent) $(`[data-qid="${q.id}"]`).classList.add('bad');
        if (!empty(q, val) || (q.type === 'matrix' && val)) ans[q.id] = val; }
      if (bad) { $('.sv-pq.bad')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      f.responses.push({ at: new Date().toISOString(), answers: ans }); save(); if (f.once) localStorage.setItem(doneKey, '1');
      $('.sv-paper').innerHTML = top + `<div class="sv-pcard"><div class="success"><div class="ring">${ic('check')}</div><h3>ส่งคำตอบเรียบร้อย</h3><p class="muted-text mt-s" style="white-space:pre-wrap">${esc(f.thanks || 'ขอบคุณสำหรับคำตอบ')}</p>${f.once ? '' : '<button class="btn btn-ghost mt" id="again">ตอบอีกครั้ง</button>'}</div></div>`;
      const ag = $('#again'); if (ag) ag.onclick = () => window.SC.render(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  }, { public: true });
})();
