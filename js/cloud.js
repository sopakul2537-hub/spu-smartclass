/* เชื่อมต่อ Supabase: อาจารย์ซิงก์ข้อมูลขึ้นคลาวด์ นักศึกษาเปิด QR จากมือถือแล้วข้อมูลส่งถึงอาจารย์
   - อาจารย์: เข้าสู่ระบบคลาวด์ด้วยอีเมลที่หน้าตั้งค่า ข้อมูลทั้งหมดซิงก์ขึ้นตาราง workspaces (อ่านได้เฉพาะเจ้าของ)
   - นักศึกษา: ลิงก์/QR มี ?w=<รหัสพื้นที่งาน> หน้าเว็บโหลดข้อมูลสาธารณะ (ตัดข้อมูลส่วนตัวแล้ว) และส่งผลเข้ากล่องรับ (inbox)
   - อาจารย์ดึงกล่องรับมารวมในข้อมูลทุก 15 วินาที */
(function () {
  const URL_ = 'https://asoouosxftmpezxmxkba.supabase.co';
  const KEY = 'sb_publishable_AKJsZnlD0Ap2JIMKJkkDuA_w97HwzHU';
  const CK = 'spu-sc-cloud', WSK = 'spu-sc-ws', OUT = 'spu-sc-outbox', SESS = 'spu-sc-session';
  const SC = window.SC; const { esc, ic, toast, D } = SC;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const SITE = () => location.origin + location.pathname;
  // กลับมาจากลิงก์ยืนยันอีเมล (index.html เก็บผลไว้ใน sessionStorage ก่อนเราเตอร์ทำงาน)
  (function authReturn() {
    const h = sessionStorage.getItem('spu-sc-authret'); if (!h) return; sessionStorage.removeItem('spu-sc-authret');
    const q = new URLSearchParams(h.replace(/^#/, ''));
    if (q.get('type') === 'recovery' && q.get('access_token')) { const at = q.get('access_token'); let email = ''; try { email = JSON.parse(atob(at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email || ''; } catch (e) { }
      const ask = () => { if (!window.SC || !window.SC.modal) return setTimeout(ask, 300); window.SC.modal({ title: 'ตั้งรหัสผ่านคลาวด์ใหม่', body: `<p class="small muted-text mb">${email ? 'บัญชี <b>' + window.SC.esc(email) + '</b>' : ''}</p><div class="field"><label for="npw">รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)</label><input class="input" id="npw" type="password" autocomplete="new-password"></div><div class="field"><label for="npw2">พิมพ์รหัสผ่านใหม่อีกครั้ง</label><input class="input" id="npw2" type="password" autocomplete="new-password"></div><div class="error-text" id="npe"></div>`,
        foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="npok">บันทึกรหัสผ่านใหม่</button>`,
        onMount: (el, close) => { el.querySelector('#npok').onclick = async () => { const a = el.querySelector('#npw').value, b = el.querySelector('#npw2').value, e = el.querySelector('#npe');
          if (a.length < 8) return e.textContent = 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'; if (a !== b) return e.textContent = 'รหัสผ่านสองช่องไม่ตรงกัน';
          try { await req('/auth/v1/user', { method: 'PUT', token: at, body: { password: a } }); close(); window.SC.toast('ตั้งรหัสผ่านใหม่แล้ว กรอกอีเมลและรหัสผ่านใหม่แล้วกด "เข้าสู่ระบบคลาวด์"'); const f = document.getElementById('ceml'); if (f && email) f.value = email; }
          catch (x) { e.textContent = 'บันทึกไม่สำเร็จ: ' + x.message + ' ถ้าลิงก์หมดอายุ ให้กด "ลืมรหัสผ่าน" ใหม่อีกครั้ง'; } }; } }); };
      setTimeout(ask, 600); return; }
    const msg = q.get('error') ? (/expired|otp/i.test(q.get('error_code') + ' ' + q.get('error_description')) ? 'ลิงก์ยืนยันหมดอายุหรือใช้ไปแล้ว ลองกด "เข้าสู่ระบบคลาวด์" ได้เลย ถ้ายังไม่ได้ ให้กดส่งอีเมลยืนยันใหม่' : 'ยืนยันอีเมลไม่สำเร็จ: ' + (q.get('error_description') || q.get('error'))) : 'ยืนยันอีเมลเรียบร้อยแล้ว กรอกอีเมลและรหัสผ่านแล้วกด "เข้าสู่ระบบคลาวด์" ได้เลย';
    setTimeout(() => window.SC && window.SC.toast && window.SC.toast(msg, q.get('error') ? 'err' : undefined), 900);
  })();
  const getC = () => { try { return JSON.parse(localStorage.getItem(CK)) || null; } catch (e) { return null; } };
  const setC = (c) => c ? localStorage.setItem(CK, JSON.stringify(c)) : localStorage.removeItem(CK);

  /* ---------- REST ---------- */
  async function req(path, { method = 'GET', body, token, prefer } = {}) {
    const h = { apikey: KEY, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    if (prefer) h.Prefer = prefer;
    const r = await fetch(URL_ + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = t; }
    if (!r.ok) { const m = (j && (j.msg || j.message || j.error_description || j.error)) || ('HTTP ' + r.status); const e = new Error(m); e.status = r.status; throw e; }
    return j;
  }
  const rpc = (fn, args, token) => req('/rest/v1/rpc/' + fn, { method: 'POST', body: args, token });

  /* ---------- ข้อมูลสาธารณะ: ตัดข้อมูลส่วนตัว ---------- */
  function maskName(n) {
    const p = String(n || '').trim().split(/\s+/); if (p.length < 2) return p[0] || '';
    const ln = p[p.length - 1]; const k = /^[เแโใไ]/.test(ln) ? 2 : 1; return p[0] + ' ' + ln.slice(0, k) + '.';
  }
  const stripQ = (q) => { const o = { ...q }; delete o.answer; delete o.answers; delete o.correct; delete o.key; return o; };
  function makePub(d) {
    const keepDays = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    return {
      version: d.version, pub: true,
      staff: [], scores: {}, notes: {}, followups: {}, audit: [], events: [], studentPins: {}, plan: {}, materials: {},
      // ประกาศที่เผยแพร่แล้ว (รวมไฟล์แนบ) ให้นักศึกษาเห็นในพอร์ทัลจากมือถือตัวเอง
      announcements: Object.fromEntries(Object.entries(d.announcements || {}).map(([cid, ns]) => [cid, (ns || []).filter(n => n.published).slice(0, 10)])),
      students: d.students.map(s => ({ id: s.id, name: maskName(s.name) })),
      courses: d.courses, enroll: d.enroll, groups: d.groups,
      assignments: d.assignments.filter(a => !a.archived),
      subs: Object.fromEntries(Object.entries(d.subs || {}).map(([aid, m]) => [aid, Object.fromEntries(Object.entries(m).map(([sid, v]) => [sid, { at: v.at, late: v.late, group: v.group }]))])),
      rounds: (d.rounds || []).filter(r => (r.close || r.date || '') >= keepDays).map(r => ({ ...r, records: Object.fromEntries(Object.entries(r.records || {}).map(([sid, v]) => [sid, { status: v.status, at: v.at }])) })),
      activities: (d.activities || []).map(a => ({ ...a, regs: (a.regs || []).map(x => ({ id: x.id, name: maskName(x.name), at: x.at })), roster: (a.roster || []).map(x => ({ id: x.id, name: maskName(x.name) })) })),
      forms: (d.forms || []).map(f => ({ ...f, responses: [], questions: (f.questions || []).map(stripQ) })),
      liveTopics: (d.liveTopics || []).map(t => ({ ...t, resp: [] })),
      games: (d.games || []).filter(g => g.open !== false).map(pubGame),
      exams: (d.exams || []).map(x => ({ ...x, attempts: (x.attempts || []).map(t => ({ sid: t.sid })) })),
      qbank: Object.fromEntries(Object.entries(d.qbank || {}).map(([c, qs]) => [c, qs.map(stripQ)])),
      portfolio: (d.portfolio || []).filter(p => p.public && p.consent === 'ครบ').map(({ score, max, link, src, owner, ...p }) => ({ ...p, ownerName: maskName(p.ownerName), collab: (p.collab || []).map(maskName) })),
    };
  }

  /* เกมสด (SPU SANOOK โหมดมือถือ): เผยแพร่เฉพาะสถานะเกม คำถามข้อปัจจุบัน และคะแนน ไม่ส่งเฉลยจนกว่าจะเฉลย */
  function pubGame(g) {
    const st = g.state || { i: -1, phase: 'lobby' }; const q = st.i >= 0 ? (g.qs || [])[st.i] : null; const showAns = st.phase === 'reveal' || st.phase === 'end';
    const pl = Object.entries(g.players || {}); const sorted = pl.map(([p, x]) => [p, x.score || 0]).sort((a, b) => b[1] - a[1]);
    const rank = {}; sorted.forEach(([p, s], i) => { rank[p] = i > 0 && sorted[i - 1][1] === s ? rank[sorted[i - 1][0]] : i + 1; });
    const last = showAns && q ? ((g.ans || {})[st.i] || {}) : {};
    return { id: g.id, title: g.title, secs: g.secs, n: (g.qs || []).length, state: { i: st.i, phase: st.phase, at: st.at, seq: st.seq || 0 },
      teams: (g.teams || []).map(x => ({ name: x.name, c: x.c, score: Math.round(x.score || 0), n: pl.filter(([, p]) => p.team === (g.teams || []).indexOf(x)).length })),
      q: q ? { q: q.q, options: q.options, ...(showAns ? { ans: q.options.indexOf(q.answer) } : {}) } : null,
      players: Object.fromEntries(pl.map(([p, x]) => [p, { s: Math.round(x.score || 0), r: rank[p], last: last[p] ? last[p].pts : null }])),
      board: sorted.slice(0, 5).map(([p, s]) => ({ name: g.players[p].name, team: g.players[p].team, s: Math.round(s) })) };
  }

  /* ---------- สิ่งที่นักศึกษาส่ง: เทียบข้อมูลก่อน/หลัง ---------- */
  function collect(d) {
    const m = new Map();
    for (const r of d.rounds || []) for (const [sid, v] of Object.entries(r.records || {})) m.set(`r|${r.id}|${sid}`, { k: 'r', r: r.id, sid, v });
    for (const [aid, mm] of Object.entries(d.subs || {})) for (const [sid, v] of Object.entries(mm || {})) m.set(`s|${aid}|${sid}`, { k: 's', aid, sid, v });
    for (const a of d.activities || []) for (const x of a.regs || []) m.set(`a|${a.id}|${x.id}`, { k: 'a', a: a.id, v: x });
    for (const f of d.forms || []) (f.responses || []).forEach((x, i) => m.set(`f|${f.id}|${i}`, { k: 'f', f: f.id, v: x }));
    for (const x of d.exams || []) for (const t of x.attempts || []) m.set(`x|${x.id}|${t.sid}`, { k: 'x', x: x.id, v: t });
    for (const t of d.liveTopics || []) (t.resp || []).forEach((x, i) => m.set(`l|${t.id}|${i}`, { k: 'l', l: t.id, v: x }));
    return m;
  }
  function diffOps(base, cur) {
    const a = collect(base), b = collect(cur), ops = [];
    for (const [k, v] of b) { const o = a.get(k); if (!o || JSON.stringify(o) !== JSON.stringify(v)) ops.push(v); }
    return ops;
  }

  /* ---------- โหมดนักศึกษา ---------- */
  const hq = () => new URLSearchParams((location.hash.split('?')[1]) || '');
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  let wsStudent = hq().get('w') || sessionStorage.getItem(WSK);
  if (wsStudent && !UUID.test(wsStudent)) wsStudent = null;
  const isPublicHash = (h) => /^#\/(s|checkin|act|f|x|l|g|gallery|privacy)(\/|\?|$)/.test(h || location.hash);
  if (wsStudent && !isPublicHash()) { sessionStorage.removeItem(WSK); wsStudent = null; }
  let base = null;

  let flushing = false;
  const readQ = () => { try { return JSON.parse(localStorage.getItem(OUT)) || []; } catch (e) { return []; } };
  async function flushOutbox() {
    if (flushing) return readQ().length; flushing = true;
    const q0 = readQ(); if (q0.some(it => !it.id)) localStorage.setItem(OUT, JSON.stringify(q0.map((it, i) => it.id ? it : { ...it, id: 'old' + i + Date.now().toString(36) })));
    try {
      const sent = new Set();
      for (const it of readQ()) { try { await rpc('send_ops', { p_ws: it.ws, p_ops: it.ops }); sent.add(it.id); } catch (e) { if (e.status && e.status < 500 && e.status !== 429) sent.add(it.id); } }
      const left = readQ().filter(it => !sent.has(it.id)); // อ่านคิวใหม่ เผื่อมีรายการเพิ่มระหว่างส่ง
      if (left.length) localStorage.setItem(OUT, JSON.stringify(left)); else localStorage.removeItem(OUT);
      return left.length;
    } finally { flushing = false; }
  }
  function studentSave() {
    const ops = diffOps(base, window.DB); base = clone(window.DB); if (!ops.length) return true;
    rpc('send_ops', { p_ws: wsStudent, p_ops: ops }).then(() => flushOutbox()).catch(() => {
      const q = readQ(); q.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), ws: wsStudent, ops }); localStorage.setItem(OUT, JSON.stringify(q));
      toast('ส่งข้อมูลไม่สำเร็จ ระบบจะลองส่งใหม่อัตโนมัติเมื่อออนไลน์ อย่าเพิ่งล้างข้อมูลเบราว์เซอร์', 'err');
    });
    return true;
  }
  if (wsStudent) {
    document.documentElement.classList.add('cloud-loading', 'cloud-student');
    sessionStorage.setItem(WSK, wsStudent);
    rpc('get_pub', { p_ws: wsStudent }).then((pub) => {
      if (!pub) throw new Error('ไม่พบข้อมูลรายวิชา');
      window.DB = pub; base = clone(pub); window.saveDB = studentSave;
    }).catch((e) => {
      window.DB = makePub(window.DB); window.DB.courses = []; window.DB.rounds = []; window.DB.activities = []; window.DB.forms = []; window.DB.exams = []; window.DB.assignments = [];
      window.saveDB = () => true; console.warn(e);
      setTimeout(() => toast('เชื่อมต่อระบบไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองสแกน QR ใหม่', 'err'), 300);
    }).finally(() => {
      const go = () => { document.documentElement.classList.remove('cloud-loading'); SC.render(); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
    });
    window.addEventListener('online', flushOutbox); setTimeout(flushOutbox, 3000);
    window.addEventListener('hashchange', () => { if (!isPublicHash()) { sessionStorage.removeItem(WSK); location.reload(); } });
  }

  /* ---------- โหมดอาจารย์ ---------- */
  async function token() {
    const c = getC(); if (!c) return null;
    if (c.exp - 60 > Date.now() / 1000) return c.at;
    try {
      const j = await req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: c.rt } });
      Object.assign(c, { at: j.access_token, rt: j.refresh_token, exp: j.expires_at || (Date.now() / 1000 + j.expires_in) }); setC(c); return c.at;
    } catch (e) { if (e.status === 400 || e.status === 401) { c.expired = true; setC(c); } throw e; }
  }
  const sessionFrom = (j, email) => ({ at: j.access_token, rt: j.refresh_token, exp: j.expires_at || (Date.now() / 1000 + j.expires_in), uid: j.user && j.user.id, email });

  let pushT = null, pushing = false, status = 'idle', lastErr = '';
  const setStatus = (s, e = '') => { status = s; lastErr = e; const el = document.getElementById('cloudStatus'); if (el) el.innerHTML = statusHTML(); };
  /* ซิงก์ขึ้นคลาวด์แบบตรวจเวอร์ชัน: เขียนได้เฉพาะเมื่อข้อมูลบนคลาวด์ยังเป็นเวอร์ชันที่เครื่องนี้รู้จัก
     ถ้าอีกเครื่องแก้ไปก่อน (updated_at ไม่ตรง) จะไม่เขียนทับ แต่ถามผู้ใช้ว่าจะดึงหรือเขียนทับ */
  let conflict = false;
  async function push(force = false) {
    const c = getC(); if (!c || !c.ws || wsStudent) return;
    if (conflict && !force) return;
    if (pushing) { schedulePush(); return; } pushing = true; setStatus('sync');
    const rev = c.rev || 0;
    try {
      const at = new Date().toISOString(); const cond = !force && c.syncedAt ? '&updated_at=eq.' + encodeURIComponent(c.syncedAt) : '';
      const rows = await req('/rest/v1/workspaces?id=eq.' + c.ws + cond + '&select=updated_at', { method: 'PATCH', token: await token(), prefer: 'return=representation', body: { data: window.DB, pub: makePub(window.DB), updated_at: at } });
      if (!rows || !rows.length) { conflict = true; setStatus('conflict'); showConflict(); return; }
      conflict = false;
      const n = getC(); if (n) { n.syncedAt = rows[0].updated_at || at; n.pushedRev = rev; n.dirty = (n.rev || 0) > rev; setC(n); if (n.dirty) schedulePush(); } setStatus('ok');
    } catch (e) { setStatus('err', e.message); }
    finally { pushing = false; }
  }
  let conflictOpen = false;
  function showConflict() {
    if (conflictOpen || !sessionStorage.getItem(SESS)) return; conflictOpen = true;
    SC.modal({ title: 'ข้อมูลบนคลาวด์ถูกแก้จากอีกเครื่อง', body: `<p>มีการบันทึกข้อมูลขึ้นคลาวด์จากอีกเครื่องหลังจากที่เครื่องนี้ซิงก์ครั้งล่าสุด ระบบจึงหยุดซิงก์ไว้ก่อนเพื่อไม่ให้ข้อมูลใดหายโดยไม่รู้ตัว</p><div class="note mt">แนะนำให้ <b>สำรองข้อมูลในเครื่องนี้</b> ไว้ก่อน แล้วเลือกว่าจะใช้ข้อมูลชุดไหน</div>`,
      foot: `<button class="btn btn-ghost" id="cfBk">${ic('download')}สำรองข้อมูลเครื่องนี้</button><button class="btn btn-ghost" id="cfMine">ใช้ข้อมูลเครื่องนี้ เขียนทับคลาวด์</button><button class="btn btn-primary" id="cfPull">ดึงข้อมูลจากคลาวด์มาใช้</button>`,
      onMount: (el, close) => {
        const done = () => { conflictOpen = false; close(); };
        el.querySelector('#cfBk').onclick = () => { SC.download(`spu-smartclass-backup-${SC.today()}.json`, JSON.stringify(window.DB), 'application/json'); toast('ดาวน์โหลดไฟล์สำรองแล้ว'); };
        el.querySelector('#cfMine').onclick = async () => { done(); conflict = false; await push(true); if (status === 'ok') toast('เขียนข้อมูลเครื่องนี้ขึ้นคลาวด์แล้ว'); };
        el.querySelector('#cfPull').onclick = async () => { done(); try { conflict = false; await pullWorkspace(getC()); toast('ดึงข้อมูลจากคลาวด์แล้ว'); document.getElementById('root').innerHTML = ''; SC.render(); setStatus('ok'); } catch (e) { toast('ดึงข้อมูลไม่สำเร็จ: ' + e.message, 'err'); } };
        const x = el.closest('.modal-bg'); if (x) new MutationObserver((m, o) => { if (!document.body.contains(x)) { conflictOpen = false; o.disconnect(); } }).observe(document.body, { childList: true });
      } });
  }
  function schedulePush() { clearTimeout(pushT); pushT = setTimeout(push, 1500); }

  // ห่อการบันทึกในเครื่อง: บันทึกแล้วซิงก์ขึ้นคลาวด์
  if (!wsStudent) {
    const localSave = window.saveDB;
    window.saveDB = function () { const ok = localSave(); const c = getC(); if (c && c.ws && !applying) { c.rev = (c.rev || 0) + 1; c.dirty = true; setC(c); schedulePush(); } return ok; };
  }
  let applying = false;

  // รวมข้อมูลจากกล่องรับ
  // รวมข้อมูลจากกล่องรับ: ใช้เวลาที่เซิร์ฟเวอร์รับ (created_at) ตัดสินสาย/ช่วงเวลา ไม่เชื่อค่าจากเครื่องนักศึกษา
  const localDay = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function applyOps(ops, at) {
    const d = window.DB; let n = 0; const when = at ? new Date(at) : new Date(); const iso = when.toISOString(); const GRACE = 2 * 60000;
    const enrolled = (cid, sid) => (d.enroll[cid] || []).includes(sid);
    for (const o of ops || []) {
      try {
        if (!o || typeof o !== 'object' || typeof o.v !== 'object' || !o.v) continue;
        if (o.k === 'r') { const r = d.rounds.find(x => x.id === o.r); if (!r || !enrolled(r.courseId, o.sid) || r.records[o.sid]) continue;
          if ((r.open && when < new Date(r.open) - GRACE) || (r.close && when > +new Date(r.close) + GRACE)) continue;
          const mins = r.open ? (when - new Date(r.open)) / 60000 : 0; r.records[o.sid] = { status: mins > 15 ? 'late' : 'present', at: iso, by: 'self' }; n++; }
        else if (o.k === 's') { const a = d.assignments.find(x => x.id === o.aid); if (!a || !enrolled(a.courseId, o.sid) || !/^(https?:\/\/|#file:)/.test(o.v.link || '')) continue;
          d.subs[o.aid] = d.subs[o.aid] || {}; if (d.subs[o.aid][o.sid] && !a.allowResubmit) continue;
          d.subs[o.aid][o.sid] = { link: String(o.v.link).slice(0, 500), at: iso, late: !!a.due && localDay(when) > a.due, by: String(o.v.by || o.sid).slice(0, 20), ...(o.v.group ? { group: String(o.v.group).slice(0, 80) } : {}) }; n++; }
        else if (o.k === 'a') { const a = d.activities.find(x => x.id === o.a); const id = String(o.v.id || ''); if (!a || !/^\d{6,12}$/.test(id) || a.regs.some(x => x.id === id)) continue;
          if ((a.start && when < new Date(a.start) - GRACE) || (a.end && when > +new Date(a.end) + GRACE)) continue;
          const inRoster = (a.roster || []).find(x => x.id === id); if (a.source === 'import' && !inRoster) continue;
          const full = inRoster || d.students.find(s => s.id === id); a.regs.push({ id, name: full ? full.name : String(o.v.name || '').slice(0, 120), at: iso, by: 'self' }); n++; }
        else if (o.k === 'f') { const f = d.forms.find(x => x.id === o.f); const ans = o.v.answers; if (!f || f.open === false || !ans || typeof ans !== 'object' || Array.isArray(ans)) continue;
          f.responses = f.responses || []; if (f.responses.length >= 2000) continue; f.responses.push({ at: iso, answers: ans, ...(f.quiz && typeof o.v.sid === 'string' ? { sid: o.v.sid.slice(0, 120), name: String(o.v.name || o.v.sid).slice(0, 120), flags: Array.isArray(o.v.flags) ? o.v.flags.slice(0, 5).map(x => String(x).slice(0, 60)) : [] } : {}) }); n++; }
        else if (o.k === 'l') { const t = (d.liveTopics || []).find(x => x.id === o.l); const v = o.v || {}; if (!t || t.open === false) continue; t.resp = t.resp || []; if (t.resp.length >= 500) continue;
          const str = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '';
          if (t.type === 'poll') { const k = v.o; if (!Number.isInteger(k) || k < 0 || k >= (t.options || []).length) continue; t.resp.push({ o: k, at: iso }); }
          else { const tx = str(v.t, t.type === 'wordcloud' ? 30 : 140); if (!tx) continue;
            if (t.type === 'wordcloud') t.resp.push({ t: tx, at: iso });
            else if (t.type === 'board') { const c = Number.isInteger(v.c) && v.c >= 0 && v.c < Math.max(1, (t.cats || []).length) ? v.c : 0; t.resp.push({ t: tx, c, at: iso }); }
            else t.resp.push({ n: str(v.n, 20), t: tx, hide: /(โง่|ควาย|เหี้ย|สัส|fuck|shit)/i.test(tx), at: iso }); }
          n++; }
        else if (o.k === 'g') { const g = (d.games || []).find(x => x.id === o.g); const v = o.v; const p = typeof v.p === 'string' ? v.p.slice(0, 24) : ''; if (!g || g.open === false || !/^[a-z0-9]{6,24}$/i.test(p)) continue;
          g.players = g.players || {};
          if (v.join) { const team = Number.isInteger(v.team) && v.team >= 0 && v.team < (g.teams || []).length ? v.team : 0; const name = String(v.name || '').trim().slice(0, 20) || 'ผู้เล่น';
            if (g.players[p]) { if ((g.state || {}).phase === 'lobby') Object.assign(g.players[p], { name, team }); } else g.players[p] = { name, team, score: 0, at: iso }; n++; continue; }
          const i = v.i, a = v.a; const pl = g.players[p]; const tm = (g.times || {})[i]; const q = (g.qs || [])[i];
          if (!pl || !q || !tm || (g.fin || {})[i] || !Number.isInteger(a) || a < 0 || a >= q.options.length) continue;
          if (when < new Date(tm.at) - 3000 || (tm.close && when > tm.close + 3000)) continue;
          g.ans = g.ans || {}; g.ans[i] = g.ans[i] || {}; if (g.ans[i][p]) continue;
          const ms = Math.max(0, when - new Date(tm.at)); const ok = q.options[a] === q.answer; const pts = ok ? Math.round((g.pts || 100) * (0.5 + 0.5 * Math.max(0, 1 - ms / ((g.secs || 20) * 1000)))) : 0;
          g.ans[i][p] = { a, ok, pts, ms }; pl.score = (pl.score || 0) + pts; n++; }
        else if (o.k === 'x') { const x = d.exams.find(e => e.id === o.x); if (x && enrolled(x.courseId, o.v.sid) && !x.attempts.some(t => t.sid === o.v.sid)) {
          const qs = (d.qbank[x.courseId] || []); const ga = SC.gradeAnswer || (() => 0); const ans = (o.v.answers && typeof o.v.answers === 'object') ? o.v.answers : {};
          const raw = (x.qids || []).reduce((s, id) => { const q = qs.find(q => q.id === id); return s + (q ? ga(q, ans[id]) : 0); }, 0);
          x.attempts.push({ sid: o.v.sid, start: o.v.start, at: iso, answers: ans, raw, flags: Array.isArray(o.v.flags) ? o.v.flags.slice(0, 10) : [], confirmed: false }); n++; } }
      } catch (e) { console.warn('skip op', o, e); }
    }
    return n;
  }
  let pulling = false; const TAB = Math.random().toString(36).slice(2);
  async function pullInbox(quiet = true) {
    const c = getC(); if (!c || !c.ws || wsStudent || pulling || c.expired) return 0;
    // หลายแท็บ (เช่น จอแสดงผล): ให้ดึงกล่องรับทีละแท็บ แท็บอื่นรับข้อมูลผ่าน localStorage
    try { const L = JSON.parse(localStorage.getItem('spu-sc-pull') || 'null'); if (L && L.tab !== TAB && Date.now() - L.at < 5000) return 0; localStorage.setItem('spu-sc-pull', JSON.stringify({ tab: TAB, at: Date.now() })); } catch (e) { }
    pulling = true;
    try {
      const t = await token();
      const rows = await req(`/rest/v1/inbox?ws=eq.${c.ws}&select=id,ops,created_at&order=id.asc&limit=500`, { token: t });
      if (!rows || !rows.length) return 0;
      let n = 0; for (const r of rows) n += applyOps(r.ops, r.created_at);
      applying = true; window.saveDB(); applying = false; { const cc = getC(); if (cc) { cc.rev = (cc.rev || 0) + 1; cc.dirty = true; setC(cc); } } await push();
      await req(`/rest/v1/inbox?ws=eq.${c.ws}&id=lte.${rows[rows.length - 1].id}`, { method: 'DELETE', token: t, prefer: 'return=minimal' });
      if (n) { if (!/^#\/(tools\/(sanook|wordcloud|poll|board|livewall)|show\/)/.test(location.hash)) toast(`รับข้อมูลจากนักศึกษาใหม่ ${n} รายการ`); if (sessionStorage.getItem(SESS) && !document.body.dataset.dirty && !document.querySelector('.modal-bg, .force-pin') && !/^#\/(settings|tools|show\/)/.test(location.hash)) SC.render(); }
      return n;
    } catch (e) { if (!quiet) toast('ดึงข้อมูลจากคลาวด์ไม่สำเร็จ: ' + e.message, 'err'); setStatus('err', e.message); return 0; }
    finally { pulling = false; applying = false; }
  }

  async function loadWorkspace(c) {
    const rows = await req('/rest/v1/workspaces?select=id,updated_at&order=updated_at.desc&limit=1', { token: await token() });
    return rows && rows[0];
  }
  async function pullWorkspace(c) {
    const rows = await req(`/rest/v1/workspaces?select=data,updated_at&id=eq.${c.ws}`, { token: await token() });
    if (!rows || !rows[0]) throw new Error('ไม่พบข้อมูลบนคลาวด์');
    window.DB = rows[0].data; applying = true; window.saveDB(); applying = false;
    c.syncedAt = rows[0].updated_at; c.dirty = false; c.pushedRev = c.rev || 0; setC(c);
    const u = JSON.parse(sessionStorage.getItem(SESS) || 'null'); const nu = u && window.DB.staff.find(s => s.id === u.id);
    if (nu) sessionStorage.setItem(SESS, JSON.stringify(nu)); else sessionStorage.removeItem(SESS);
  }
  // เริ่มต้น: ถ้ามีข้อมูลใหม่กว่าบนคลาวด์ (จากอีกเครื่อง) ให้ดึงลงมา
  async function startup() {
    const c = getC(); if (!c || !c.ws || wsStudent || c.expired) return;
    try {
      const w = await loadWorkspace(c); if (!w) return;
      const newer = !c.syncedAt || new Date(w.updated_at) > new Date(c.syncedAt);
      if (c.dirty && newer && c.syncedAt) { conflict = true; setStatus('conflict'); setTimeout(showConflict, 800); return; }
      if (c.dirty) await push();
      else if (newer) { await pullWorkspace(c); SC.render(); }
      await pullInbox(); setStatus('ok');
    } catch (e) { setStatus('err', e.message); }
  }
  if (!wsStudent) {
    document.addEventListener('DOMContentLoaded', () => setTimeout(startup, 300));
    setInterval(() => { if (!document.hidden) pullInbox(); }, 15000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pullInbox(); });
  }

  // ลิงก์และ QR สำหรับนักศึกษาแนบรหัสพื้นที่งาน
  SC.wsHash = (hash) => { const c = getC(); if (!c || !c.ws || !/^#\/(s|checkin|act|f|x|l|g|gallery)\b/.test(hash)) return hash; return hash + (hash.includes('?') ? '&' : '?') + 'w=' + c.ws; };

  /* ---------- การ์ดตั้งค่า ---------- */
  function statusHTML() {
    const c = getC(); if (!c) return '';
    if (c.expired) return `<span class="badge b-warn">ต้องเข้าสู่ระบบคลาวด์ใหม่</span>`;
    if (!c.ws) return `<span class="badge b-warn">ยังไม่ได้อัปโหลดข้อมูล</span>`;
    const t = c.syncedAt ? new Date(c.syncedAt).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : '–';
    return status === 'conflict' ? `<span class="badge b-warn">หยุดซิงก์: ข้อมูลบนคลาวด์ถูกแก้จากอีกเครื่อง</span>` : status === 'sync' ? `<span class="badge">กำลังซิงก์…</span>` : status === 'err' ? `<span class="badge b-bad">ซิงก์ไม่สำเร็จ</span> <span class="small muted-text">${esc(lastErr)}</span>` : `<span class="badge b-ok">ซิงก์แล้ว</span> <span class="small muted-text">ล่าสุด ${t}</span>`;
  }
  function cardHTML() {
    const c = getC();
    if (!c || c.expired) return `<section class="card mt" id="cloudCard"><div class="card-head">${ic('upload')}<h3>ระบบคลาวด์ (ให้นักศึกษาใช้จากมือถือได้)</h3></div><div class="card-pad set-body">
      <p class="small muted-text">เข้าสู่ระบบคลาวด์เพื่อเก็บข้อมูลบนเซิร์ฟเวอร์ ใช้ได้หลายเครื่อง และให้การเช็กชื่อ ส่งงาน ลงทะเบียน แบบฟอร์ม และข้อสอบจากมือถือนักศึกษาส่งถึงอาจารย์</p>
      <div class="row-2 set-fields"><div class="field"><label for="ceml">อีเมล</label><input class="input" id="ceml" type="email" autocomplete="username" value="${esc(c ? c.email : '')}"></div>
      <div class="field"><label for="cpw">รหัสผ่านคลาวด์ (อย่างน้อย 8 ตัว)</label><input class="input" id="cpw" type="password" autocomplete="current-password"></div></div>
      <div class="error-text" id="cErr" role="alert"></div>
      <div class="set-actions"><button class="btn btn-primary" id="cIn">เข้าสู่ระบบคลาวด์</button><button class="btn btn-ghost" id="cUp">สมัครบัญชีคลาวด์ใหม่</button><button class="btn btn-ghost" id="cForgot">ลืมรหัสผ่าน</button></div></div></section>`;
    return `<section class="card mt" id="cloudCard"><div class="card-head">${ic('upload')}<h3>ระบบคลาวด์</h3></div><div class="card-pad set-body">
      <p class="small">เข้าสู่ระบบเป็น <b>${esc(c.email)}</b> · <span id="cloudStatus">${statusHTML()}</span></p>
      ${c.ws ? `<p class="small muted-text mt-s">QR และลิงก์สำหรับนักศึกษาที่สร้างจากเบราว์เซอร์นี้จะส่งข้อมูลถึงอาจารย์ผ่านคลาวด์ ระบบดึงข้อมูลใหม่ทุก 15 วินาที</p>
        <div class="set-actions"><button class="btn btn-primary" id="cSync">ซิงก์ตอนนี้</button><button class="btn btn-ghost" id="cPull">ดึงข้อมูลจากคลาวด์ทับในเครื่อง</button><button class="btn btn-ghost" id="cOut">ออกจากระบบคลาวด์</button></div>`
      : `<div class="note warn mt">ยังไม่มีข้อมูลบนคลาวด์ กดปุ่มด้านล่างเพื่ออัปโหลดข้อมูลทั้งหมดในเบราว์เซอร์นี้ขึ้นคลาวด์ (ข้อมูลอ่านได้เฉพาะบัญชีนี้)</div>
        <div class="set-actions"><button class="btn btn-primary" id="cInit">อัปโหลดข้อมูลขึ้นคลาวด์</button><button class="btn btn-ghost" id="cOut">ออกจากระบบคลาวด์</button></div>`}</div></section>`;
  }
  function bindCard() {
    const $ = (s) => document.querySelector(s); const err = (m) => { const e = $('#cErr'); if (e) e.textContent = m; };
    const redraw = () => { const old = $('#cloudCard'); if (old) { old.outerHTML = cardHTML(); bindCard(); } };
    // ปุ่มส่งอีเมลยืนยันใหม่ (ลิงก์ในอีเมลจะพากลับมาที่เว็บนี้)
    const resendBtn = (email) => { const e = $('#cErr'); if (!e || $('#cResend')) return; e.insertAdjacentHTML('afterend', '<button class="btn btn-ghost btn-sm mt-s" id="cResend">ส่งอีเมลยืนยันใหม่</button>');
      $('#cResend').onclick = async () => { try { await req('/auth/v1/resend?redirect_to=' + encodeURIComponent(SITE()), { method: 'POST', body: { type: 'signup', email } }); toast('ส่งอีเมลยืนยันใหม่แล้ว กรุณาเปิดอีเมลล่าสุด'); } catch (x) { err('ส่งอีเมลไม่สำเร็จ: ' + x.message + ' (ถ้าเพิ่งส่งไป ให้รอประมาณ 1 นาทีแล้วลองใหม่)'); } }; };
    const creds = () => { const email = $('#ceml').value.trim(), pw = $('#cpw').value; if (!/^\S+@\S+\.\S+$/.test(email)) { err('กรุณากรอกอีเมลให้ถูกต้อง'); return null; } if (pw.length < 8) { err('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'); return null; } return { email, pw }; };
    const after = async (c) => {
      const w = await loadWorkspace(c);
      if (w) { c.ws = w.id; setC(c);
        if (await SC.confirmBox('พบข้อมูลบนคลาวด์', 'บัญชีนี้มีข้อมูลบนคลาวด์อยู่แล้ว ต้องการ <b>ดึงข้อมูลจากคลาวด์มาแทนข้อมูลในเบราว์เซอร์นี้</b> ไหม (ถ้าเลือกยกเลิก ข้อมูลในเบราว์เซอร์นี้จะถูกอัปโหลดทับข้อมูลบนคลาวด์)', 'ดึงจากคลาวด์', false)) { await pullWorkspace(c); toast('ดึงข้อมูลจากคลาวด์แล้ว'); SC.render(); return; }
        await push(true); toast('อัปโหลดข้อมูลในเบราว์เซอร์นี้ขึ้นคลาวด์แล้ว');
      } else toast('เข้าสู่ระบบคลาวด์แล้ว');
      redraw();
    };
    if ($('#cIn')) $('#cIn').onclick = async () => { const k = creds(); if (!k) return; err('');
      try { const j = await req('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: k.email, password: k.pw } }); const c = sessionFrom(j, k.email); setC(c); await after(c); }
      catch (e) { if (/Email not confirmed/i.test(e.message)) { err('ยังไม่ได้ยืนยันอีเมล กรุณากดลิงก์ยืนยันในอีเมลก่อน'); resendBtn(k.email); return; } err( /Invalid login/i.test(e.message) ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' : 'เข้าสู่ระบบไม่สำเร็จ: ' + e.message); } };
    if ($('#cForgot')) $('#cForgot').onclick = async () => { const email = $('#ceml').value.trim(); if (!/^\S+@\S+\.\S+$/.test(email)) { err('กรอกอีเมลที่ใช้สมัครก่อน แล้วกด "ลืมรหัสผ่าน" อีกครั้ง'); $('#ceml').focus(); return; } err('');
      try { await req('/auth/v1/recover?redirect_to=' + encodeURIComponent(SITE()), { method: 'POST', body: { email } }); toast('ส่งอีเมลตั้งรหัสผ่านใหม่แล้ว'); const e = $('#cErr'); if (e) { e.style.color = 'var(--ok, #15803D)'; e.textContent = 'ส่งอีเมลไปที่ ' + email + ' แล้ว เปิดอีเมลล่าสุดแล้วกดลิงก์ เว็บจะเปิดหน้าตั้งรหัสผ่านใหม่ให้'; } }
      catch (x) { err('ส่งอีเมลไม่สำเร็จ: ' + x.message + ' (ถ้าเพิ่งส่งไป ให้รอประมาณ 1 นาทีแล้วลองใหม่)'); } };
    if ($('#cUp')) $('#cUp').onclick = async () => { const k = creds(); if (!k) return; err('');
      try { const j = await req('/auth/v1/signup?redirect_to=' + encodeURIComponent(SITE()), { method: 'POST', body: { email: k.email, password: k.pw } });
        if (j && j.access_token) { const c = sessionFrom(j, k.email); setC(c); await after(c); }
        else { err('สมัครแล้ว กรุณาเปิดอีเมลแล้วกดลิงก์ยืนยัน จากนั้นกลับมากด "เข้าสู่ระบบคลาวด์"'); resendBtn(k.email); } }
      catch (e) { err('สมัครไม่สำเร็จ: ' + e.message); } };
    if ($('#cInit')) $('#cInit').onclick = async () => { const c = getC();
      try { const at = new Date().toISOString(); const rows = await req('/rest/v1/workspaces', { method: 'POST', token: await token(), prefer: 'return=representation', body: { data: window.DB, pub: makePub(window.DB), updated_at: at } });
        c.ws = rows[0].id; c.syncedAt = rows[0].updated_at || at; c.dirty = false; c.pushedRev = c.rev || 0; setC(c); status = 'ok'; toast('อัปโหลดข้อมูลขึ้นคลาวด์แล้ว'); redraw(); }
      catch (e) { if (/schema cache|PGRST20[25]|does not exist/i.test(e.message)) SC.modal({ title: 'ยังไม่ได้ตั้งค่าฐานข้อมูลบน Supabase', body: '<p>ฐานข้อมูลยังไม่มีตารางสำหรับเก็บข้อมูล ต้องรันไฟล์ <b>supabase/setup.sql</b> หนึ่งครั้ง</p><ol class="mt-s"><li>เปิด Supabase แล้วไปที่ SQL Editor</li><li>เปิดไฟล์ setup.sql ด้วย Notepad คัดลอกทั้งหมดไปวาง</li><li>กด Run แล้วกลับมากด "อัปโหลดข้อมูลขึ้นคลาวด์" อีกครั้ง</li></ol>', foot: '<a class="btn btn-primary" target="_blank" rel="noopener" href="https://supabase.com/dashboard/project/asoouosxftmpezxmxkba/sql/new">เปิด SQL Editor</a>' }); else toast('อัปโหลดไม่สำเร็จ: ' + e.message, 'err'); } };
    if ($('#cSync')) $('#cSync').onclick = async () => { if (conflict) { showConflict(); return; } await push(); const n = await pullInbox(false); if (status === 'ok') toast(n ? `ซิงก์แล้ว รับข้อมูลใหม่ ${n} รายการ` : 'ซิงก์แล้ว'); };
    if ($('#cPull')) $('#cPull').onclick = async () => { if (!await SC.confirmBox('ดึงข้อมูลจากคลาวด์', 'ข้อมูลในเบราว์เซอร์นี้จะถูกแทนที่ด้วยข้อมูลบนคลาวด์ แนะนำให้สำรองข้อมูลก่อน', 'ดึงข้อมูล')) return;
      try { await pullWorkspace(getC()); toast('ดึงข้อมูลจากคลาวด์แล้ว'); document.getElementById('root').innerHTML = ''; SC.render(); } catch (e) { toast('ดึงข้อมูลไม่สำเร็จ: ' + e.message, 'err'); } };
    if ($('#cOut')) $('#cOut').onclick = async () => { if (!await SC.confirmBox('ออกจากระบบคลาวด์', 'ข้อมูลในเบราว์เซอร์นี้ยังอยู่ แต่จะไม่ซิงก์ และ QR ใหม่จะใช้ได้เฉพาะเครื่องนี้', 'ออกจากระบบ')) return;
      const c = getC(); if (c) req('/auth/v1/logout', { method: 'POST', token: c.at }).catch(() => {}); setC(null); redraw(); };
  }
  function injectCard() {
    if (wsStudent || !/^#\/settings$/.test(location.hash.split('?')[0]) || document.getElementById('cloudCard')) return;
    const anchor = document.getElementById('backupCard'); if (!anchor) return;
    anchor.insertAdjacentHTML('beforebegin', cardHTML()); bindCard();
  }
  document.addEventListener('DOMContentLoaded', () => { new MutationObserver(() => Promise.resolve().then(injectCard)).observe(document.getElementById('root'), { childList: true, subtree: true }); });

  // ให้ AI ออกข้อสอบผ่าน Edge Function (API key อยู่บน Supabase เท่านั้น)
  async function genExam(body) { const t = await token(); if (!t) { const e = new Error('ต้องเข้าสู่ระบบคลาวด์ที่หน้าตั้งค่าก่อน'); e.status = 401; throw e; } return req('/functions/v1/gen-exam', { method: 'POST', body, token: t }); }
  /* เกมสด: นักศึกษาดึงสถานะเกม (ใช้ get_game ถ้ามี เพื่อลดปริมาณข้อมูล ถ้าไม่มีใช้ get_pub) และส่งคำตอบเข้ากล่องรับทันที */
  let hasGetGame = null;
  async function fetchGame(gid) {
    if (!wsStudent) { const g = (window.DB.games || []).find(x => x.id === gid); return g && g.open !== false ? pubGame(g) : null; }
    if (hasGetGame !== false) { try { const g = await rpc('get_game', { p_ws: wsStudent, p_id: gid }); hasGetGame = true; return g; } catch (e) { if (e.status === 404 || /get_game|function/i.test(e.message)) hasGetGame = false; else throw e; } }
    const pub = await rpc('get_pub', { p_ws: wsStudent }); return ((pub && pub.games) || []).find(x => x.id === gid) || null;
  }
  async function sendGame(gid, v) {
    const op = { k: 'g', g: gid, v };
    if (!wsStudent) { applyOps([op], new Date().toISOString()); window.saveDB(); return true; }
    try { await rpc('send_ops', { p_ws: wsStudent, p_ops: [op] }); return true; }
    catch (e) { try { await new Promise(r => setTimeout(r, 600)); await rpc('send_ops', { p_ws: wsStudent, p_ops: [op] }); return true; } catch (e2) { return false; } }
  }
  const liveReady = () => { const c = getC(); return !!(c && c.ws && !c.expired); };
  SC.cloud = { makePub, diffOps, applyOps, push, pullInbox, getC, genExam, fetchGame, sendGame, pubGame, liveReady };
})();
