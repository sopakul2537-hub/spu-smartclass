/* ความปลอดภัยและความทนทานของข้อมูล: สำรอง/กู้คืน, บังคับเปลี่ยน PIN, ล็อกเมื่อใส่ PIN ผิด, ออกจากระบบเมื่อไม่ใช้งาน, ป้ายเว็บต้นแบบ, นโยบายความเป็นส่วนตัว */
(function () {
  const { $, esc, ic, toast, modal, confirmBox, D, me, route, render, hashPin, download } = window.SC;
  const SESS = 'spu-sc-session', LAST = 'spu-sc-lastbackup', ACT = 'spu-sc-lastactive', IDLE_MIN = 30;
  const save = () => window.saveDB();
  const weakPin = (p) => /^(\d)\1{5}$/.test(p) || '0123456789'.includes(p) || '9876543210'.includes(p);

  /* ---------- ขอให้เบราว์เซอร์เก็บข้อมูลถาวร ---------- */
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

  /* ---------- สำรองและกู้คืนข้อมูล ---------- */
  function backup() {
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    download(`spu-smartclass-backup-${stamp}.json`, JSON.stringify(D(), null, 1), 'application/json');
    localStorage.setItem(LAST, String(Date.now())); toast('ดาวน์โหลดไฟล์สำรองข้อมูลแล้ว เก็บไว้ในที่ปลอดภัย');
    document.querySelectorAll('.backup-nag').forEach(x => x.remove());
  }
  function restore() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return; let d;
      try { d = JSON.parse(await f.text()); } catch (e) { toast('ไฟล์นี้ไม่ใช่ไฟล์สำรองข้อมูลที่ถูกต้อง', 'err'); return; }
      if (!d || d.version !== 2 || !Array.isArray(d.staff) || !Array.isArray(d.courses)) { toast('ไฟล์นี้ไม่ใช่ไฟล์สำรองของ SPU SmartClass', 'err'); return; }
      if (!await confirmBox('กู้คืนข้อมูล', `ข้อมูลทั้งหมดในเบราว์เซอร์นี้จะถูกแทนที่ด้วยไฟล์ <b>${esc(f.name)}</b> (${d.courses.length} รายวิชา · ${d.staff.length} บัญชี) แนะนำให้สำรองข้อมูลปัจจุบันก่อน`, 'กู้คืนข้อมูล')) return;
      window.DB = d; if (!save()) return;
      const u = me(); const nu = u && d.staff.find(s => s.id === u.id);
      if (nu) sessionStorage.setItem(SESS, JSON.stringify(nu)); else sessionStorage.removeItem(SESS);
      toast('กู้คืนข้อมูลแล้ว'); $('#root').innerHTML = ''; render();
    };
    inp.click();
  }
  function backupCard() {
    const last = +localStorage.getItem(LAST) || 0; let size = 0; try { size = (localStorage.getItem('spu-smartclass-v1') || '').length * 2; } catch (e) {}
    return `<section class="card mt" id="backupCard"><div class="card-head">${ic('download')}<h3>สำรองและกู้คืนข้อมูล</h3></div><div class="card-pad set-body">
      <p class="small muted-text">ข้อมูลทั้งหมดเก็บอยู่ในเบราว์เซอร์นี้เท่านั้น ถ้าล้างประวัติเบราว์เซอร์หรือเปลี่ยนเครื่อง ข้อมูลจะหายได้ ควรสำรองเป็นไฟล์อย่างน้อยสัปดาห์ละครั้ง</p>
      <p class="small set-meta">สำรองล่าสุด: <b>${last ? new Date(last).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : 'ยังไม่เคยสำรอง'}</b> · ขนาดข้อมูลประมาณ ${(size / 1048576).toFixed(2)} MB จากที่เบราว์เซอร์ให้ราว 5 MB</p>
      <div class="set-actions"><button class="btn btn-primary" id="bkDo">${ic('download')} สำรองข้อมูล (.json)</button><button class="btn btn-ghost" id="bkRestore">${ic('upload')} กู้คืนจากไฟล์</button></div></div></section>`;
  }

  /* ---------- ล้างข้อมูลตัวอย่าง เพื่อเริ่มใส่ข้อมูลจริง ---------- */
  function clearSample() {
    const d = D(); const n = (x) => Array.isArray(x) ? x.length : Object.values(x || {}).reduce((s, v) => s + (Array.isArray(v) ? v.length : 0), 0);
    const demoIds = { c1: 'BUS101', c2: 'MKT205', c3: 'MGT340' };
    const own = (d.courses || []).filter(c => demoIds[c.id] !== c.code);
    const rows = [['รายวิชา', (d.courses || []).length], ['นักศึกษา', (d.students || []).length], ['งานและหัวข้อการประเมิน', (d.assignments || []).length], ['ประกาศ', n(d.announcements)], ['สื่อการสอน', n(d.materials)], ['รอบเช็กชื่อ', (d.rounds || []).length], ['ข้อสอบ', (d.exams || []).length], ['แบบฟอร์ม / แบบทดสอบ', (d.forms || []).length], ['กิจกรรมสด (Word Cloud, โพล ฯลฯ)', (d.liveTopics || []).length], ['กิจกรรมลงทะเบียน', (d.activities || []).length], ['ผลงานในแฟ้มสะสมผลงาน', (d.portfolio || []).length], ['กิจกรรมในปฏิทิน', (d.events || []).length]].filter(r => r[1] > 0);
    modal({ title: 'ล้างข้อมูลตัวอย่าง', body: `
      <p>ระบบจะลบข้อมูลต่อไปนี้ออกจากเบราว์เซอร์นี้${(window.SC.cloud && (window.SC.cloud.getC() || {}).ws) ? ' <b>และจากคลาวด์</b>' : ''} เพื่อให้เริ่มใส่ข้อมูลจริงได้</p>
      ${rows.length ? `<ul class="clear-list">${rows.map(r => `<li><span>${r[0]}</span><b>${r[1].toLocaleString('th-TH')}</b></li>`).join('')}</ul>` : '<p class="muted-text small mt-s">ตอนนี้ไม่มีข้อมูลรายวิชาเหลืออยู่แล้ว</p>'}
      ${own.length ? `<div class="note warn mt-s">มีรายวิชาที่คุณสร้างเอง ${own.length} วิชา (${own.slice(0, 4).map(c => esc(c.code)).join(', ')}${own.length > 4 ? ' …' : ''}) จะถูกลบด้วย ถ้ายังต้องการใช้ ให้สำรองข้อมูลไว้ก่อน</div>` : ''}
      <div class="note mt-s">${ic('check')} <span><b>เก็บไว้:</b> บัญชีผู้ใช้ รหัสพนักงาน PIN ข้อมูลส่วนตัว และการตั้งค่าการแสดงผล</span></div>
      <label class="flex mt" style="align-items:flex-start"><input type="checkbox" id="clBk" checked style="margin-top:5px"><span><b style="font-weight:500">ดาวน์โหลดไฟล์สำรองก่อนล้าง</b><br><span class="small muted-text">ถ้าเปลี่ยนใจ กู้คืนได้จาก ตั้งค่า › สำรองและกู้คืนข้อมูล › กู้คืนจากไฟล์</span></span></label>
      <div class="field mt"><label for="clTx">พิมพ์คำว่า <b>ล้างข้อมูล</b> เพื่อยืนยัน</label><input class="input" id="clTx" autocomplete="off" placeholder="ล้างข้อมูล"></div>`,
      foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-danger" id="clOk" disabled>${ic('trash')}ล้างข้อมูลตัวอย่าง</button>`,
      onMount: (el, close) => {
        const ok = el.querySelector('#clOk'), tx = el.querySelector('#clTx');
        tx.oninput = () => { ok.disabled = tx.value.trim() !== 'ล้างข้อมูล'; };
        tx.focus();
        ok.onclick = () => {
          if (el.querySelector('#clBk').checked) backup();
          const u = me();
          if (!window.clearAllData()) { toast('ล้างข้อมูลไม่สำเร็จ', 'err'); return; }
          const nu = u && D().staff.find(s => s.id === u.id); if (nu) sessionStorage.setItem(SESS, JSON.stringify(nu));
          ['spu-sc-planper'].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
          close(); toast('ล้างข้อมูลตัวอย่างแล้ว เริ่มเพิ่มรายวิชาจริงได้เลย');
          $('#root').innerHTML = ''; if (location.hash === '#/' || location.hash === '') render(); else location.hash = '#/';
        };
      } });
  }
  window.SC.clearSample = clearSample;
  document.addEventListener('click', (e) => { if (e.target.closest('[data-add-course]') && window.SC.courseForm) window.SC.courseForm(); });

  /* ตารางและรายการที่ยังไม่มีข้อมูล: แสดงข้อความแทนพื้นที่ว่าง */
  function fillEmpty(v) {
    v.querySelectorAll('table.tbl > tbody').forEach(tb => { if (tb.rows.length) return; const n = tb.closest('table').querySelectorAll('thead th').length || 1;
      tb.innerHTML = `<tr class="empty-tr"><td colspan="${n}" class="empty small">ยังไม่มีรายการ</td></tr>`; });
    v.querySelectorAll('ul.list').forEach(ul => { if (ul.children.length) return; ul.innerHTML = '<li class="empty-li small muted-text">ยังไม่มีรายการ</li>'; });
  }

  /* แถบแจ้งที่หน้าหลัก เมื่อยังมีข้อมูลตัวอย่าง */
  function demoNag() {
    const v = document.getElementById('view'); if (!v || (location.hash.slice(1) || '/') !== '/' || v.querySelector('.demo-nag') || !window.hasSampleData || !window.hasSampleData()) return;
    const d = document.createElement('div'); d.className = 'note demo-nag mb row';
    d.innerHTML = `${ic('info')}<span class="grow"><b>ตอนนี้เป็นข้อมูลตัวอย่าง</b> (BUS101, MKT205, MGT340) ล้างออกก่อนเริ่มใส่รายวิชาและนักศึกษาจริง</span><button class="btn btn-sm btn-danger" data-clr>${ic('trash')}ล้างข้อมูลตัวอย่าง</button>`;
    d.querySelector('[data-clr]').onclick = clearSample; v.prepend(d);
  }

  /* ---------- บังคับตั้ง PIN ใหม่เมื่อยังใช้ PIN เริ่มต้น ---------- */
  function forcePin() {
    const u = me(); if (!u || document.querySelector('.force-pin')) return;
    const s = D().staff.find(x => x.id === u.id); if (!s || s.pinHash) return;
    const bg = document.createElement('div'); bg.className = 'force-pin modal-lock';
    bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="fpT"><div class="modal-head"><h3 id="fpT">ตั้ง PIN ใหม่ก่อนเริ่มใช้งาน</h3></div><div class="modal-body">
      <p class="small muted-text">บัญชีนี้ยังใช้ PIN เริ่มต้นซึ่งคนอื่นอาจรู้ กรุณาตั้ง PIN ใหม่ 6 หลักที่เดายาก</p>
      <div class="field mt"><label for="fp1">PIN ใหม่ 6 หลัก</label><input class="input pin-input" id="fp1" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div>
      <div class="field"><label for="fp2">ยืนยัน PIN ใหม่</label><input class="input pin-input" id="fp2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div>
      <div class="error-text" id="fpErr" role="alert"></div></div>
      <div class="modal-foot"><button class="btn btn-ghost" id="fpOut">ออกจากระบบ</button><button class="btn btn-primary" id="fpOk">บันทึก PIN ใหม่</button></div></div>`;
    document.body.appendChild(bg); setTimeout(() => $('#fp1', bg).focus(), 30);
    $('#fpOut', bg).onclick = () => { bg.remove(); sessionStorage.removeItem(SESS); location.hash = '/'; render(); };
    const ok = async () => {
      const p1 = $('#fp1', bg).value.trim(), p2 = $('#fp2', bg).value.trim(), err = $('#fpErr', bg);
      if (!/^\d{6}$/.test(p1)) { err.textContent = 'PIN ต้องเป็นตัวเลข 6 หลัก'; return; }
      if (weakPin(p1)) { err.textContent = 'PIN นี้เดาง่ายเกินไป เช่น 123456 หรือ 111111 กรุณาเลือกใหม่'; return; }
      if (p1 !== p2) { err.textContent = 'PIN ทั้งสองช่องไม่ตรงกัน'; return; }
      s.pinHash = await hashPin(s.id, p1); delete s.pinId; save(); sessionStorage.setItem(SESS, JSON.stringify(s));
      bg.remove(); toast('ตั้ง PIN ใหม่แล้ว ครั้งต่อไปให้ใช้ PIN นี้เข้าสู่ระบบ');
    };
    $('#fpOk', bg).onclick = ok; bg.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
  }

  /* ---------- ออกจากระบบอัตโนมัติเมื่อไม่ใช้งาน ---------- */
  const touch = () => { try { sessionStorage.setItem(ACT, String(Date.now())); } catch (e) {} };
  ['click', 'keydown', 'pointermove', 'scroll', 'touchstart'].forEach(ev => document.addEventListener(ev, (() => { let t = 0; return () => { const n = Date.now(); if (n - t > 15000) { t = n; touch(); } }; })(), { passive: true, capture: true }));
  function idleCheck() {
    if (!sessionStorage.getItem(SESS)) return;
    const last = +sessionStorage.getItem(ACT) || 0;
    if (last && Date.now() - last > IDLE_MIN * 60000) {
      sessionStorage.removeItem(SESS); document.querySelectorAll('.force-pin').forEach(x => x.remove());
      location.hash = '/'; render(); setTimeout(() => toast(`ออกจากระบบอัตโนมัติ เพราะไม่ได้ใช้งานเกิน ${IDLE_MIN} นาที`, 'err'), 50);
    }
  }
  setInterval(idleCheck, 30000); document.addEventListener('visibilitychange', () => { if (!document.hidden) idleCheck(); });

  /* ---------- ล็อกการเข้าสู่ระบบเมื่อใส่ PIN ผิด 5 ครั้ง ---------- */
  const LOCK = 'spu-sc-loginlock', MAXF = 5, LOCK_MIN = 5;
  const lockGet = () => { try { return JSON.parse(localStorage.getItem(LOCK)) || { f: 0, until: 0 }; } catch (e) { return { f: 0, until: 0 }; } };
  const lockSet = (v) => localStorage.setItem(LOCK, JSON.stringify(v));
  function guardLogin() {
    const form = document.getElementById('loginForm'); if (!form || form.dataset.guard) return; form.dataset.guard = '1';
    const err = document.getElementById('loginErr');
    form.addEventListener('submit', (e) => {
      const l = lockGet();
      if (l.until > Date.now()) { e.stopImmediatePropagation(); e.preventDefault(); err.textContent = `ใส่ PIN ผิดหลายครั้ง ระบบล็อกไว้ชั่วคราว ลองใหม่ได้ใน ${Math.ceil((l.until - Date.now()) / 60000)} นาที`; return; }
      setTimeout(() => {
        if (sessionStorage.getItem(SESS)) { localStorage.removeItem(LOCK); touch(); return; }
        if (!/PIN ไม่ถูกต้อง/.test(err.textContent)) return;
        const n = lockGet(); n.f = (n.until && n.until <= Date.now() ? 0 : n.f) + 1; n.until = 0;
        if (n.f >= MAXF) { n.until = Date.now() + LOCK_MIN * 60000; n.f = 0; err.textContent = `ใส่ PIN ผิด ${MAXF} ครั้ง ระบบล็อกการเข้าสู่ระบบ ${LOCK_MIN} นาที`; }
        else err.textContent = `PIN ไม่ถูกต้อง (เหลืออีก ${MAXF - n.f} ครั้งก่อนระบบล็อก ${LOCK_MIN} นาที)`;
        lockSet(n);
      }, 400);
    }, true);
  }

  /* ---------- ป้ายเว็บต้นแบบ ---------- */
  const PROTO_LOCAL = `<div class="proto-note" role="note">${ic('info')}<span><b>เว็บต้นแบบ</b> ข้อมูลเก็บอยู่ในเบราว์เซอร์ของเครื่องนี้เท่านั้น ยังไม่ส่งถึงเครื่องอื่น · <a href="#/privacy">นโยบายความเป็นส่วนตัว</a></span></div>`;
  const PROTO_CLOUD = `<div class="proto-note cloud" role="note">${ic('info')}<span>ข้อมูลที่ส่งจากหน้านี้จะถึงอาจารย์ผ่านระบบคลาวด์ ระบบแสดงชื่อแบบย่อเพื่อความเป็นส่วนตัว · <a href="#/privacy">นโยบายความเป็นส่วนตัว</a></span></div>`;
  const PROTOf = () => document.documentElement.classList.contains('cloud-student') ? PROTO_CLOUD : PROTO_LOCAL;

  /* ---------- เตือนให้สำรองข้อมูลทุกสัปดาห์ ---------- */
  function nag() {
    const v = document.getElementById('view'); if (!v || (location.hash.slice(1) || '/') !== '/' || v.querySelector('.backup-nag')) return;
    const last = +localStorage.getItem(LAST) || 0; if (Date.now() - last < 7 * 864e5) return;
    const d = document.createElement('div'); d.className = 'note warn backup-nag mb row';
    d.innerHTML = `${ic('download')}<span class="grow">${last ? 'ไม่ได้สำรองข้อมูลมากกว่า 7 วันแล้ว' : 'ยังไม่เคยสำรองข้อมูล'} ข้อมูลทั้งหมดอยู่ในเบราว์เซอร์นี้เท่านั้น</span><button class="btn btn-sm btn-primary" data-bk>สำรองตอนนี้</button>`;
    d.querySelector('[data-bk]').onclick = backup; v.prepend(d);
  }

  /* ---------- ลิงก์ข้ามไปเนื้อหา ---------- */
  function skipLink() {
    if (document.querySelector('.skip-link')) return;
    const a = document.createElement('a'); a.className = 'skip-link'; a.href = '#'; a.textContent = 'ข้ามไปที่เนื้อหา';
    a.onclick = (e) => { e.preventDefault(); const t = document.getElementById('view') || document.getElementById('root'); t.setAttribute('tabindex', '-1'); t.focus(); };
    document.body.prepend(a);
  }

  /* ---------- หลังแสดงผลทุกครั้ง ---------- */
  function after() {
    skipLink();
    const root = document.getElementById('root');
    if (document.getElementById('loginForm')) {
      guardLogin();
      const box = document.querySelector('#loginForm'); if (box && !box.querySelector('.proto-note')) box.insertAdjacentHTML('beforeend', PROTO_LOCAL);
      return;
    }
    if (!document.getElementById('view')) { // หน้าสาธารณะ (นักศึกษา)
      if (root.firstElementChild && !root.querySelector('.proto-note') && !/^#\/(privacy|wall|exam-clock)/.test(location.hash)) root.insertAdjacentHTML('afterbegin', `<div class="proto-wrap">${PROTOf()}</div>`);
      return;
    }
    if (!sessionStorage.getItem(ACT)) touch();
    forcePin(); nag(); demoNag(); fillEmpty(document.getElementById('view'));
    if (/^#\/settings/.test(location.hash) && !document.getElementById('backupCard')) {
      const v = document.getElementById('view'); const anchor = v.querySelector('.grid') || v.firstElementChild;
      if (anchor) { anchor.insertAdjacentHTML('afterend', backupCard()); $('#bkDo').onclick = backup; $('#bkRestore').onclick = restore; }
    }
  }
  let q = false; const sched = () => { if (q) return; q = true; Promise.resolve().then(() => { q = false; try { after(); } catch (e) { console.warn(e); } }); };
  document.addEventListener('DOMContentLoaded', () => { new MutationObserver(sched).observe(document.getElementById('root'), { childList: true, subtree: true }); sched(); });

  /* ---------- นโยบายความเป็นส่วนตัว ---------- */
  route('/privacy', (root) => {
    root.innerHTML = `<div class="public-page"><article class="card" style="max-width:760px;margin:32px auto;padding:28px">
      <h1 style="font-size:24px;margin-bottom:12px">นโยบายความเป็นส่วนตัว (เว็บต้นแบบ)</h1>
      <p>SPU SmartClass ในขณะนี้เป็น <b>เว็บต้นแบบ</b> สำหรับทดลองใช้งาน ข้อมูลรายชื่อ คะแนน และการเข้าเรียนที่แสดงเป็น <b>ข้อมูลตัวอย่าง</b></p>
      <h2 class="mt" style="font-size:18px">ข้อมูลเก็บที่ไหน</h2>
      <p>ข้อมูลทั้งหมดเก็บอยู่ใน localStorage ของเบราว์เซอร์บนเครื่องที่ใช้งานเท่านั้น ไม่ถูกส่งไปยังเซิร์ฟเวอร์ใด ผู้ที่ใช้เครื่องเดียวกันอาจเห็นข้อมูลได้ จึงควรออกจากระบบทุกครั้งหลังใช้งาน (ระบบจะออกให้อัตโนมัติเมื่อไม่ใช้งาน ${IDLE_MIN} นาที)</p>
      <h2 class="mt" style="font-size:18px">ข้อควรระวัง</h2>
      <ul style="padding-left:20px;line-height:1.8"><li>ยังไม่ควรกรอกข้อมูลส่วนบุคคลจริงของนักศึกษา จนกว่าจะมีระบบหลังบ้านที่ยืนยันตัวตนผ่านบัญชีมหาวิทยาลัย</li><li>การเช็กชื่อและส่งงานจากมือถือนักศึกษาจะยังไม่ส่งถึงเครื่องของอาจารย์</li><li>ล้างข้อมูลได้ที่ ตั้งค่า &gt; ข้อมูลตัวอย่าง หรือล้างข้อมูลเว็บไซต์ในเบราว์เซอร์</li></ul>
      <p class="mt"><a class="btn btn-ghost" href="#/">${ic('arrowLeft')} กลับหน้าหลัก</a></p></article></div>`;
  }, { public: true });

  window.SC.backup = backup; window.SC.restore = restore; window.SC.forcePin = forcePin;
})();
