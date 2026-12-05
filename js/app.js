/* SPU SmartClass — แกนหลัก: ไอคอน ตัวช่วย เส้นทาง โครงหน้า หน้าหลัก */
(function () {
  /* ---------- Icons (line) ---------- */
  const P = {
    screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    printer: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9.5"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
    tasks: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.2 1.2L7 4.8M3.5 12l1.2 1.2L7 10.8M3.5 18l1.2 1.2L7 16.8"/>',
    chart: '<path d="M3 21h18"/><rect x="5" y="11" width="3" height="7" rx="1"/><rect x="10.5" y="6" width="3" height="12" rx="1"/><rect x="16" y="13" width="3" height="5" rx="1"/>',
    sparkles: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    clipboard: '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2.5h6V4"/><path d="M9 11h6M9 15h4"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
    megaphone: '<path d="M3 10v4a1 1 0 0 0 1 1h3l6 4V5L7 9H4a1 1 0 0 0-1 1z"/><path d="M17 8.5a5 5 0 0 1 0 7"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M4 20h16"/>',
    upload: '<path d="M12 20V9M7 14l5-5 5 5"/><path d="M4 4h16"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5M5 12h11"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', viewGrid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>', viewList: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
    slides: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/>',
    grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    poll: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8a4.5 4.5 0 0 1-.5 10z"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v9h14v-9"/><path d="M12 8S10.5 3 8 3.5 7 8 12 8zM12 8s1.5-5 4-4.5S17 8 12 8z"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    form: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 8 5-3 5 3-1.5-8"/>',
    ticket: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M13 6v12" stroke-dasharray="2 2"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    wall: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  };
  const ic = (n, cls = '') => `<svg class="svg ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

  /* ---------- Helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const TH_MF = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  function fmtDate(s, withYear = true) { if (!s) return '–'; const d = new Date(s.length <= 10 ? s + 'T00:00' : s); const ce = window.DB?.prefs?.dateFmt === 'intl'; return d.getDate() + ' ' + TH_M[d.getMonth()] + (withYear ? ' ' + (ce ? d.getFullYear() : String(d.getFullYear() + 543).slice(2)) : ''); }
  function fmtTime(s) { if (!s) return '–'; const d = new Date(s); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' น.'; }
  function fmtDT(s) { return s ? fmtDate(s) + ' ' + fmtTime(s) : '–'; }
  function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function uid(p = 'id') { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function nowLocal() { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); }

  function toast(msg, type = 'ok') {
    let box = $('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; document.body.appendChild(box); }
    const t = document.createElement('div'); t.className = 'toast ' + type; t.setAttribute('role', type === 'err' ? 'alert' : 'status'); t.innerHTML = ic(type === 'ok' ? 'checkCircle' : 'info') + '<span>' + esc(msg) + '</span>';
    box.appendChild(t); setTimeout(() => t.remove(), type === 'err' ? 6000 : 3200);
  }

  function modal({ title, body, foot, wide = false, onMount }) {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-close aria-label="ปิด">${ic('x')}</button></div><div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div>`;
    const close = () => { bg.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(bg);
    const first = bg.querySelector('input,select,textarea,button.btn'); if (first) setTimeout(() => first.focus(), 30);
    if (onMount) onMount(bg, close);
    return { el: bg, close };
  }
  function confirmBox(title, text, okLabel = 'ตกลง', danger = true) {
    return new Promise((res) => {
      modal({ title, body: `<p>${text}</p>`, foot: `<button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${esc(okLabel)}</button>`,
        onMount: (el, close) => { el.querySelector('[data-ok]').onclick = () => { close(); res(true); }; el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => res(false))); } });
    });
  }

  // QR แบบมีแบรนด์: จุดมุมโค้ง ตาสามมุมสีน้ำเงิน และโลโก้ SPU ตรงกลาง (ใช้ระดับแก้ผิด Q จึงยังสแกนได้แม้มีโลโก้)
  // โลโก้ SPU ทางการ (เวกเตอร์จากไฟล์ .ai ของมหาวิทยาลัย)
  const SPU_K = 'M65.46 52.95C62.93 50.07 59.42 47.36 55.08 44.88C50.79 42.46 45.21 40.36 38.52 38.69C34.37 37.63 30.98 36.64 28.46 35.71C26.12 34.85 24.3 33.99 23.1 33.17C22.22 32.58 21.62 31.94 21.37 31.37C21.04 30.65 20.88 29.81 20.88 28.81C20.88 26.09 21.94 23.970 24.2 22.16C26.66 20.19 30.32 19.19 35.06 19.19C39.53 19.19 42.98 20.21 45.6 22.28C48.23 24.38 49.87 26.94 50.6 30.17L51.44 33.8L68.96 30.01L68.53 26.58C68.04 22.7 66.84 19.1 64.95 15.85C63.07 12.63 60.62 9.81 57.63 7.45C54.7 5.13 51.26 3.28 47.41 1.98C43.58 0.66 39.42 0 35.06 0C30.19 0 25.66 0.71 21.57 2.1C17.43 3.52 13.84 5.49 10.88 7.96C7.86 10.51 5.47 13.61 3.82 17.18C2.15 20.74 1.31 24.66 1.31 28.81C1.31 33.85 2.43 38.12 4.64 41.51C6.74 44.73 9.45 47.42 12.72 49.52C15.82 51.51 19.34 53.12 23.19 54.31C26.82 55.43 30.42 56.43 33.89 57.27C46.43 60.41 52.79 64.93 52.79 70.69C52.79 72.01 52.44 73.2 51.75 74.34C50.96 75.63 49.83 76.82 48.4 77.87C46.89 78.97 45.08 79.85 43.01 80.47C40.88 81.13 38.59 81.45 36.2 81.45C31.45 81.45 27.6 80.37 24.38 78.14C21.23 75.95 19.24 73.42 18.31 70.33L17.32 67.05L0 70.59L0.45 74.08C0.96 77.92 2.29 81.54 4.46 84.83C6.550 88.03 9.21 90.83 12.38 93.18C15.53 95.55 19.2 97.39 23.29 98.69C27.37 99.98 31.7 100.64 36.2 100.64C41.08 100.64 45.73 99.86 50.05 98.34C54.36 96.8 58.18 94.71 61.4 92.08C64.69 89.42 67.34 86.24 69.26 82.63C71.23 78.94 72.23 74.92 72.23 70.69C72.23 67.97 71.77 65.08 70.86 62.11C69.9 58.99 68.09 55.91 65.46 52.95M131.54 51.1L112.3 51.1L112.3 20.33L131.54 20.33C133.64 20.33 135.54 20.71 137.33 21.52C139.18 22.34 140.82 23.46 142.2 24.84C143.58 26.22 144.67 27.86 145.44 29.71C146.21 31.56 146.6 33.55 146.6 35.65C146.6 37.83 146.21 39.87 145.44 41.71C144.67 43.56 143.58 45.2 142.21 46.56C140.82 47.97 139.18 49.08 137.34 49.9C135.54 50.7 133.64 51.1 131.54 51.1M155.96 11.23C152.85 8.13 149.16 5.63 144.97 3.85C140.77 2.05 136.24 1.14 131.54 1.14L92.85 1.14L92.85 98.36L112.3 98.36L112.3 70.28L131.54 70.28C136.25 70.28 140.77 69.37 144.97 67.58C149.16 65.8 152.85 63.31 155.96 60.19C159.07 57.1 161.57 53.41 163.4 49.23C165.24 45.03 166.18 40.46 166.18 35.65C166.18 30.93 165.24 26.4 163.4 22.18C161.57 18.02 159.07 14.33 155.96 11.23M247.34 1.14L247.34 54.99C247.34 56.06 247.26 57.47 247.1 59.2C246.95 60.87 246.62 62.69 246.13 64.62C245.65 66.51 244.92 68.45 243.94 70.38C243.06 72.16 241.81 73.79 240.26 75.26C238.71 76.71 236.72 77.91 234.34 78.88C231.97 79.82 229.02 80.31 225.57 80.31C210.72 80.31 203.8 72.26 203.8 54.99L203.8 1.14L184.22 1.14L184.22 54.99C184.22 68.99 187.84 80 194.97 87.73C202.17 95.54 212.47 99.52 225.57 99.52C231.69 99.52 237.36 98.45 242.43 96.37C247.57 94.28 252 91.21 255.61 87.28C259.18 83.37 261.99 78.61 263.91 73.14C265.82 67.75 266.78 61.64 266.78 54.99L266.78 1.14Z', SPU_T = 'M3.14 126.6C4.49 127.86 5.93 128.58 7.46 128.73C8.99 128.87 10.04 128.61 10.6 127.97C11.16 127.31 11.29 126.64 10.98 125.97C10.68 125.29 9.22 124.69 6.61 124.16C4.01 123.63 2.35 122.58 1.67 120.99C0.97 119.4 1.12 117.74 2.1 115.98C3.09 114.24 4.89 113.33 7.52 113.25C10.14 113.18 12.49 114.12 14.57 116.04L11.94 118.67C10.48 117.5 9.03 116.91 7.57 116.9C6.11 116.87 5.31 117.36 5.13 118.34C4.97 119.32 5.76 119.99 7.49 120.37C9.22 120.73 10.85 121.28 12.38 122C13.91 122.73 14.76 124.02 14.93 125.88C15.09 127.75 14.58 129.26 13.41 130.41C12.25 131.59 10.65 132.2 8.61 132.28C6.56 132.35 4.86 132.06 3.47 131.4C2.09 130.75 1.13 129.98 0.58 129.09ZM24.91 117.19L24.91 121.94L29.67 121.94C30.46 121.94 31.12 121.72 31.63 121.27C32.15 120.8 32.4 120.22 32.4 119.49C32.4 118.76 32.15 118.2 31.63 117.8C31.12 117.39 30.5 117.19 29.77 117.19ZM21.26 113.53L30.03 113.53C32.05 113.53 33.59 114.13 34.66 115.33C35.74 116.54 36.22 118.17 36.11 120.23C36 122.29 34.86 123.84 32.67 124.9L36.17 132L31.86 132L28.57 125.39L24.91 125.42L24.91 132L21.26 132ZM43.43 113.53H47.08V132H43.43ZM58.09 117.19L58.09 121.94L62.85 121.94C63.54 121.91 64.09 121.66 64.49 121.18C64.89 120.71 65.09 120.13 65.09 119.43C65.09 118.74 64.85 118.2 64.38 117.8C63.91 117.39 63.35 117.19 62.74 117.19ZM54.44 113.53L62.85 113.53C66.26 113.9 68.28 115.54 68.89 118.47C69 120.66 68.58 122.36 67.6 123.58C66.36 124.83 64.69 125.45 62.58 125.45L58.09 125.45L58.09 132L54.44 132ZM79.31 124.47L83.56 124.5L81.39 118.28ZM79.9 113.53L83.39 113.53L90.41 132L86.31 132L84.65 127.99L78.08 127.99L76.8 132L72.76 132ZM94.46 113.53L108.73 113.53L108.73 117.19L103.42 117.19L103.42 132L99.59 132L99.59 117.19L94.46 117.19ZM115.19 113.53L118.85 113.53L118.85 124.5C118.82 125.46 119.17 126.4 119.9 127.31C120.63 128.22 121.58 128.69 122.74 128.73C123.88 128.73 124.79 128.32 125.48 127.5C126.17 126.67 126.52 125.74 126.53 124.7L126.53 113.53L130.2 113.53L130.2 125.24C130.11 127.13 129.4 128.77 128.05 130.17C126.7 131.58 124.97 132.29 122.86 132.33C120.71 132.41 118.89 131.62 117.39 129.99C115.9 128.35 115.16 126.76 115.19 125.24ZM137.54 113.53L141.01 113.53L146.06 124.84L151.14 113.53L154.73 113.53L154.73 132L151.07 132L151.07 121.58L146 132.28L141.03 121.79L141.03 132L137.54 132ZM0.4 140.67L4.05 140.67L4.05 151.64C4.03 152.6 4.38 153.53 5.11 154.44C5.84 155.35 6.78 155.83 7.95 155.87C9.08 155.87 9.99 155.46 10.68 154.64C11.38 153.81 11.72 152.89 11.74 151.84L11.74 140.67L15.4 140.67L15.4 152.37C15.32 154.27 14.6 155.91 13.25 157.31C11.9 158.72 10.17 159.43 8.06 159.46C5.92 159.55 4.09 158.76 2.6 157.13C1.1 155.48 0.37 153.9 0.4 152.37ZM21.05 140.67L24.72 140.67L32.64 151.82L32.64 140.67L36.31 140.67L36.31 159.14L32.64 159.14L24.72 147.01L24.72 159.14L21.05 159.14ZM43.11 140.67H46.75V159.14H43.11ZM51.34 140.67L56.16 140.67L60.04 152.59L64.58 140.67L68.78 140.67L61.89 159.14L58.29 159.14ZM73.84 140.67L86.45 140.67L86.45 144.33L77.49 144.33L77.49 147.63L82.8 147.63L82.8 151.09L77.49 151.09L77.49 155.67L86.99 155.67L86.99 159.14L73.82 159.14ZM97.84 144.33L97.84 149.09L102.59 149.09C103.4 149.09 104.05 148.85 104.56 148.4C105.07 147.95 105.33 147.36 105.33 146.63C105.33 145.9 105.07 145.34 104.56 144.94C104.05 144.53 103.43 144.33 102.71 144.33ZM94.19 140.67L102.97 140.67C104.98 140.67 106.52 141.27 107.6 142.47C108.67 143.68 109.16 145.31 109.05 147.37C108.93 149.42 107.79 150.98 105.6 152.04L109.1 159.14L104.8 159.14L101.51 152.53L97.84 152.56L97.84 159.14L94.19 159.14ZM117.25 153.73C118.59 155 120.03 155.72 121.56 155.87C123.09 156 124.14 155.75 124.7 155.09C125.26 154.44 125.39 153.78 125.09 153.1C124.78 152.43 123.32 151.83 120.72 151.3C118.11 150.77 116.46 149.71 115.77 148.13C115.08 146.55 115.22 144.88 116.2 143.14C117.19 141.38 118.99 140.47 121.62 140.4C124.24 140.32 126.59 141.26 128.67 143.18L126.04 145.81C124.58 144.65 123.13 144.04 121.67 144.03C120.21 144.01 119.4 144.5 119.24 145.48C119.07 146.47 119.86 147.13 121.58 147.51C123.32 147.86 124.95 148.42 126.48 149.14C128.01 149.87 128.86 151.17 129.02 153.02C129.19 154.88 128.68 156.4 127.52 157.56C126.35 158.73 124.75 159.35 122.7 159.42C120.67 159.49 118.96 159.19 117.57 158.54C116.18 157.89 115.22 157.11 114.69 156.23ZM135.36 140.67H139V159.14H135.36ZM145.82 140.67L160.09 140.67L160.09 144.33L154.79 144.33L154.79 159.14L150.95 159.14L150.95 144.33L145.82 144.33ZM164.43 140.67L168.75 140.67L173.45 148.49L178.08 140.67L182.25 140.67L175.34 152.01L175.34 159.14L171.49 159.14L171.49 151.84Z', SPU_B = 'M184.22 132.28H266.78V113.53H184.22Z';
  const SPU_PINK = '#E5007E';
  // วางเครื่องหมาย SPU (ตัวอักษร + แถบชมพู) ให้กว้าง w หน่วย ที่จุด x,y
  const spuMarkG = (x, y, w, ink = '#1D1D1B') => { const s = w / 266.78; return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(4)})"><path fill="${ink}" d="${SPU_K}"/><path fill="${SPU_PINK}" d="${SPU_B}"/></g>`; };
  function qrSVG(text, size = 220, { logo = true } = {}) {
    try { const q = qrcode(0, logo ? 'Q' : 'M'); q.addData(unescape(encodeURIComponent(text))); q.make(); const n = q.getModuleCount(); const m = 4, c = size / (n + m * 2), o = (k) => (k + m) * c;
      const inFinder = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
      const L = logo ? Math.round(n * 0.22) | 1 : 0, l0 = (n - L) / 2; const inLogo = (x, y) => logo && x >= l0 - 1 && x < l0 + L + 1 && y >= l0 - 1 && y < l0 + L + 1;
      let dots = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x) && !inFinder(x, y) && !inLogo(x, y)) dots += `<rect x="${(o(x) + c * .03).toFixed(2)}" y="${(o(y) + c * .03).toFixed(2)}" width="${(c * .94).toFixed(2)}" height="${(c * .94).toFixed(2)}" rx="${(c * .28).toFixed(2)}"/>`;
      const eye = (x, y) => `<rect x="${(o(x) + c / 2).toFixed(2)}" y="${(o(y) + c / 2).toFixed(2)}" width="${(c * 6).toFixed(2)}" height="${(c * 6).toFixed(2)}" rx="${(c * 1.8).toFixed(2)}" fill="none" stroke="#0B1F3A" stroke-width="${c.toFixed(2)}"/><rect x="${o(x + 2).toFixed(2)}" y="${o(y + 2).toFixed(2)}" width="${(c * 3).toFixed(2)}" height="${(c * 3).toFixed(2)}" rx="${(c * .9).toFixed(2)}" fill="url(#qg)"/>`;
      const lg = logo ? (() => { const s0 = o(l0 - .5), w = c * (L + 1), mw = w * .76, mh = mw * 132.28 / 266.78; return `<rect x="${s0.toFixed(2)}" y="${s0.toFixed(2)}" width="${w.toFixed(2)}" height="${w.toFixed(2)}" rx="${(w * .22).toFixed(2)}" fill="#fff" stroke="#E3EAF5" stroke-width="${(c * .25).toFixed(2)}"/>${spuMarkG(s0 + (w - mw) / 2, s0 + (w - mh) / 2, mw)}`; })() : '';
      return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="QR code"><defs><linearGradient id="qg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2563C9"/><stop offset="1" stop-color="#0B1F3A"/></linearGradient></defs><rect width="100%" height="100%" fill="#fff"/><g fill="#0B1F3A">${dots}</g>${eye(0, 0)}${eye(n - 7, 0)}${eye(0, n - 7)}${lg}</svg>`;
    } catch (e) { return '<div class="small muted-text">สร้าง QR ไม่สำเร็จ</div>'; }
  }
  function baseURL() { return location.href.split('#')[0]; }
  const shortURL = (u) => u.replace(/^https?:\/\//, '').replace(/\?.*$/, (q) => q.length > 18 ? q.slice(0, 16) + '…' : q);
  // บอกว่า QR นี้เป็นของอะไร รายวิชาไหน เพื่อให้อาจารย์ตรวจก่อนแจกได้
  function qrInfo(hash, title) {
    const d = window.DB || {}; const [, kind, a, b] = (hash.split('?')[0].match(/^#\/([a-z]+)\/([^/]+)(?:\/([^/]+))?/) || []);
    const crs = (cid) => { const c = (d.courses || []).find(x => x.id === cid); return c ? `${c.code} ${c.name} · กลุ่ม ${c.section}` : ''; };
    const LT = { wordcloud: 'Word Cloud', poll: 'Live Poll', board: 'Brainstorm Board', livewall: 'แชตสด' };
    if (kind === 'x') { const e = (d.exams || []).find(x => x.id === a); return { kind: 'ข้อสอบออนไลน์', course: e ? crs(e.courseId) : '', name: e ? e.title : title }; }
    if (kind === 's') { const x = b && (d.assignments || []).find(y => y.id === b); return { kind: b ? 'ส่งงาน' : 'ส่งงาน (ทุกหัวข้อ)', course: crs(a), name: x ? x.title : title }; }
    if (kind === 'checkin') { const r = (d.rounds || []).find(x => x.id === a); return { kind: 'เช็กชื่อเข้าเรียน', course: r ? crs(r.courseId) : '', name: r ? r.name : title }; }
    if (kind === 'act') { const x = (d.activities || []).find(y => y.id === a); return { kind: 'ลงทะเบียนกิจกรรม', course: x && (x.courseCode || x.courseName) ? `${x.courseCode || ''} ${x.courseName || ''}`.trim() : '', name: x ? x.name : title }; }
    if (kind === 'f') { const f = (d.forms || []).find(x => x.id === a); return { kind: f && f.quiz ? 'แบบทดสอบ' : 'แบบสำรวจ', course: f && f.courseId ? crs(f.courseId) : '', name: f ? f.title : title }; }
    if (kind === 'l') { const t = (d.liveTopics || []).find(x => x.id === a); return { kind: t ? 'กิจกรรมสด · ' + LT[t.type] : 'กิจกรรมสด', course: t && t.courseId ? crs(t.courseId) : '', name: t ? t.title : title }; }
    return { kind: '', course: '', name: title };
  }
  function qrModal(title, ctx, hash) {
    const info = qrInfo(hash, title); title = info.name || title;
    // ตัดส่วนที่ซ้ำกับชื่อประเภท/รหัสวิชาออกจากบรรทัดรายละเอียด
    const code = info.course.split(' ')[0]; ctx = String(ctx || '').split(' · ').filter(p => p && p !== info.kind && !(code && p.startsWith(code)) && !Object.values({ a: 'แบบทดสอบ', b: 'แบบสำรวจ', c: 'กิจกรรมสดในชั้นเรียน', d: 'ทุกรายวิชา' }).includes(p) && !/^(Word Cloud|Live Poll|Brainstorm Board|แชตสด)/.test(p)).join(' · ');
    const url = baseURL() + (window.SC.wsHash ? window.SC.wsHash(hash) : hash);
    const noCloud = /^#\/(s|checkin|act|f|x|l|g)\//.test(hash) && !(window.SC.cloud && window.SC.cloud.liveReady && window.SC.cloud.liveReady());
    modal({ title: 'QR Code', wide: false, body: `${noCloud ? `<div class="lv-warn qr-nocloud">${ic('lock')}<span><b>ยังไม่ได้เข้าสู่ระบบคลาวด์</b> QR นี้ใช้ได้เฉพาะในเครื่องนี้ นักศึกษาที่สแกนจะเห็นว่า "ไม่พบ" <a href="#/settings">ไปเข้าสู่ระบบคลาวด์</a></span></div>` : ''}<div class="qr-card qr-v2" id="qrCard"><div class="qr-top"><div class="qr-brand"><span class="qr-mark">SPU</span><span class="qr-bn"><b>SmartClass</b><small>SRIPATUM UNIVERSITY</small></span></div>${info.kind ? `<div class="qr-kind">${esc(info.kind)}</div>` : ''}<h3>${esc(title)}</h3>${info.course ? `<div class="qr-course">รายวิชา ${esc(info.course)}</div>` : ''}${ctx ? `<div class="qr-ctx">${esc(ctx)}</div>` : ''}</div><div class="qr-frame"><div class="qr">${qrSVG(url, 260)}</div></div><ol class="qr-steps"><li><b>1</b>เปิดกล้องโทรศัพท์</li><li><b>2</b>สแกน QR</li><li><b>3</b>ทำตามหน้าจอ</li></ol></div><div class="link-box qr-link"><input class="input input-sm" readonly value="${esc(url)}" aria-label="ลิงก์"><button class="btn btn-soft btn-sm" data-copy>${ic('copy')}คัดลอก</button></div>`,
      foot: `<a class="btn btn-ghost" href="${esc(hash)}" target="_blank">${ic('eye')}ตัวอย่าง</a><button class="btn btn-ghost" data-full>${ic('screen')}ขึ้นจอ</button><button class="btn btn-ghost" data-print>${ic('printer')}พิมพ์</button><button class="btn btn-primary" data-png>${ic('download')}ดาวน์โหลด PNG</button>`,
      onMount: (el) => { el.querySelector('[data-copy]').onclick = () => { navigator.clipboard?.writeText(url); toast('คัดลอกลิงก์แล้ว'); };
        el.querySelector('[data-png]').onclick = () => qrPNG(title, ctx, url, info);
        el.querySelector('[data-print]').onclick = () => { document.body.classList.add('qr-printing'); const done = () => { document.body.classList.remove('qr-printing'); window.removeEventListener('afterprint', done); }; window.addEventListener('afterprint', done); window.print(); setTimeout(done, 1500); };
        el.querySelector('[data-full]').onclick = () => qrStage(title, ctx, url, info); } });
  }
  // โหมดขึ้นจอโปรเจกเตอร์: QR ใหญ่เต็มจอ กดที่ไหนก็ได้หรือ Esc เพื่อปิด
  function qrStage(title, ctx, url, info = {}) {
    const d = document.createElement('div'); d.className = 'qr-stage'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'QR เต็มจอ');
    d.innerHTML = `<div class="qr-stage-in"><div class="qr-brand"><span class="qr-mark">SPU</span><span>SmartClass</span>${info.kind ? `<span class="qr-kind">${esc(info.kind)}</span>` : ''}</div><h1>${esc(title)}</h1>${info.course || ctx ? `<div class="qr-stage-ctx">${esc([info.course, ctx].filter(Boolean).join(' · '))}</div>` : ''}<div class="qr-stage-qr">${qrSVG(url, 600)}</div><p>สแกนด้วยกล้องโทรศัพท์ · <span class="mono">${esc(shortURL(url))}</span></p><button class="btn btn-ghost" data-x>ปิด (Esc)</button></div>`;
    const close = () => { d.remove(); document.removeEventListener('keydown', key, true); if (document.fullscreenElement) document.exitFullscreen?.(); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    d.addEventListener('click', close); document.addEventListener('keydown', key, true); document.body.appendChild(d); d.requestFullscreen?.().catch(() => {});
  }
  // การ์ด QR ขนาดพิมพ์ 1080×1350 สำหรับแชร์หรือพิมพ์ติดห้อง
  function qrPNG(title, ctx, url, info = {}) {
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); const F = '"IBM Plex Sans Thai","Noto Sans Thai",Tahoma,sans-serif';
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0B1F3A'); bg.addColorStop(.55, '#173A78'); bg.addColorStop(1, '#2563C9'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.globalAlpha = .07; g.fillStyle = '#fff'; [[960, 120, 260], [80, 1250, 300], [1010, 1180, 140]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); g.globalAlpha = 1;
    // แบรนด์
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(70, 66, 84, 84, 20); g.fill(); { const s = 66 / 266.78; g.save(); g.translate(79, 108 - 132.28 * s / 2); g.scale(s, s); g.fillStyle = '#1D1D1B'; g.fill(new Path2D(SPU_K)); g.fillStyle = SPU_PINK; g.fill(new Path2D(SPU_B)); g.restore(); } g.textBaseline = 'middle';
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `600 40px ${F}`; g.fillText('SmartClass', 176, 96); g.fillStyle = '#FF7AC0'; g.font = `500 24px ${F}`; g.fillText('SRIPATUM UNIVERSITY', 178, 134);
    // ชื่อ
    const wrap = (t, x, y, max, lh, lines = 2) => { const out = []; let line = ''; for (const ch of t) { if (g.measureText(line + ch).width > max) { out.push(line); line = ch; } else line += ch; } out.push(line); out.slice(0, lines).forEach((l, i) => g.fillText(i === lines - 1 && out.length > lines ? l.slice(0, -1) + '…' : l, x, y + i * lh)); return Math.min(out.length, lines); };
    g.textBaseline = 'alphabetic'; let y = 226;
    if (info.kind) { g.font = `600 26px ${F}`; const kw = g.measureText(info.kind).width + 36; g.fillStyle = SPU_PINK; g.beginPath(); g.roundRect(70, y - 34, kw, 46, 23); g.fill(); g.fillStyle = '#fff'; g.fillText(info.kind, 88, y - 2); y += 70; }
    g.fillStyle = '#fff'; g.font = `600 52px ${F}`; const nl = wrap(title, 70, y, 940, 64); y += nl * 64 - 14;
    if (info.course) { g.fillStyle = '#E3ECFA'; g.font = `500 30px ${F}`; wrap('รายวิชา ' + info.course, 70, y + 10, 940, 40, 1); y += 46; }
    if (ctx) { g.fillStyle = '#C7D7F0'; g.font = `400 26px ${F}`; wrap(ctx, 70, y + 8, 940, 36, 1); y += 40; }
    // กรอบ QR
    const top = y + 24, size = Math.max(420, Math.min(680, 1196 - top - 94)), x0 = (W - size - 80) / 2;
    g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 40; g.shadowOffsetY = 16; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x0, top, size + 80, size + 80, 44); g.fill(); g.restore();
    // ขั้นตอน
    const steps = ['เปิดกล้องโทรศัพท์', 'สแกน QR', 'ทำตามหน้าจอ'], sy = 1250; g.font = `500 26px ${F}`; g.textBaseline = 'middle';
    steps.forEach((t, i) => { const cx = 70 + i * 330; g.fillStyle = SPU_PINK; g.beginPath(); g.arc(cx + 20, sy, 20, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(String(i + 1), cx + 20, sy + 1); g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText(t, cx + 52, sy); });
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = `400 20px ${F}`; g.fillText(shortURL(url).slice(0, 80), 70, 1306);
    const img = new Image(); img.onload = () => { g.drawImage(img, x0 + 40, top + 40, size, size);
      cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'qr-' + title.replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 40) + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('ดาวน์โหลดการ์ด QR แล้ว'); }, 'image/png'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(qrSVG(url, size));
  }

  function download(name, content, mime = 'text/csv;charset=utf-8') { name = String(name).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-');
    const blob = new Blob([mime.startsWith('text/csv') ? '﻿' + content : content], { type: mime });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const safeCell = (v) => typeof v === 'string' && /^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v) ? "'" + v : v;
  function toCSV(rows) { return rows.map(r => r.map(v => { const s = String(safeCell(v) ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n'); }
  // ส่งออกแบบ Excel (SpreadsheetML) รักษารหัสนักศึกษาเป็นข้อความและภาษาไทย
  function toXLS(rows, sheet = 'Sheet1') {
    const cell = (v) => { const isNum = typeof v === 'number'; return `<Cell><Data ss:Type="${isNum ? 'Number' : 'String'}">${esc(v ?? '')}</Data></Cell>`; };
    return `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="${esc(sheet)}"><Table>${rows.map(r => '<Row>' + r.map(cell).join('') + '</Row>').join('')}</Table></Worksheet></Workbook>`;
  }
  function writeRows(name, rows, kind) {
    if (kind === 'xls') { if (window.SC.downloadXLSX) window.SC.downloadXLSX(name, rows.map(r => r.map(v => v ?? ''))); else download(name + '.xls', toXLS(rows), 'application/vnd.ms-excel'); }
    else download(name + '.csv', toCSV(rows));
    toast('ส่งออกไฟล์ ' + (kind === 'xls' ? 'Excel' : 'CSV') + ' แล้ว');
  }
  // ถามทุกครั้งก่อนส่งออก: เอาข้อมูลทั้งหมด หรือเลือกเฉพาะคอลัมน์/แถว (ตั้งค่าเริ่มต้นจากครั้งล่าสุดของชุดข้อมูลเดียวกัน)
  function exportRows(name, rows, kind, opts = {}) {
    if (opts.direct || /template|import-problems/.test(name) || !rows || rows.length < 2) return writeRows(name, rows, kind);
    const head = rows[0].map(h => String(h ?? '')), data = rows.slice(1), key = 'spu-sc-xp:' + head.join('|');
    let mem = {}; try { mem = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) {}
    const st = { mode: mem.mode || 'all', fmt: kind || mem.fmt || 'xls', cols: new Set(head.map((h, i) => i).filter(i => !mem.cols || mem.cols.includes(head[i]))), by: '', vals: null, q: '' };
    if (!st.cols.size) head.forEach((h, i) => st.cols.add(i));
    const filt = head.map((h, i) => ({ i, vs: [...new Set(data.map(r => String(r[i] ?? '')))] })).filter(x => x.vs.length >= 2 && x.vs.length <= 40 && x.vs.length < data.length);
    const mf = mem.by && filt.find(f => head[f.i] === mem.by);
    if (mf) { st.by = String(mf.i); st.vals = new Set((mem.vals || []).filter(v => mf.vs.includes(v))); if (!st.vals.size) st.vals = new Set(mf.vs); }
    const result = () => { if (st.mode === 'all') return rows; const ci = head.map((h, i) => i).filter(i => st.cols.has(i)); const q = st.q.trim().toLowerCase();
      const keep = data.filter(r => (st.by === '' || st.vals.has(String(r[+st.by] ?? ''))) && (!q || r.some(v => String(v ?? '').toLowerCase().includes(q))));
      return [ci.map(i => head[i]), ...keep.map(r => ci.map(i => r[i]))]; };
    modal({ title: 'ส่งออกข้อมูล', wide: true, body: `<div class="xp">
      <div class="xp-modes"><label class="xp-mode"><input type="radio" name="xpm" value="all"><span><b>ข้อมูลทั้งหมด</b><small>ทุกคอลัมน์ ทุกแถว (${data.length} แถว × ${head.length} คอลัมน์)</small></span></label><label class="xp-mode"><input type="radio" name="xpm" value="pick"><span><b>เลือกเฉพาะข้อมูล</b><small>เลือกคอลัมน์และกรองแถวเอง</small></span></label></div>
      <div id="xpPick">
        <div class="xp-sec"><div class="xp-h"><b>คอลัมน์ที่ต้องการ</b><span class="grow"></span><button type="button" class="btn btn-ghost btn-sm" data-cols="all">เลือกทั้งหมด</button><button type="button" class="btn btn-ghost btn-sm" data-cols="none">ล้าง</button></div><div class="xp-chips">${head.map((h, i) => `<label class="xp-chip"><input type="checkbox" data-c="${i}"><span>${esc(h || 'คอลัมน์ ' + (i + 1))}</span></label>`).join('')}</div></div>
        <div class="xp-sec"><div class="xp-h"><b>กรองแถว</b>${filt.length ? `<select class="input input-sm" id="xpBy" style="width:auto"><option value="">ทุกแถว (ไม่กรอง)</option>${filt.map(f => `<option value="${f.i}">ตาม${esc(head[f.i])}</option>`).join('')}</select>` : ''}<span class="grow"></span><input class="input input-sm" id="xpQ" placeholder="เฉพาะแถวที่มีคำ เช่น รหัส หรือชื่อ" style="max-width:260px"></div><div class="xp-chips" id="xpVals"></div></div>
        <div class="xp-sec"><div class="xp-h"><b>ตัวอย่าง</b><span class="small muted-text" id="xpSum"></span></div><div class="table-wrap xp-prev" id="xpPrev"></div></div>
      </div>
      <div class="xp-fmt"><span>รูปแบบไฟล์</span><label class="xp-chip"><input type="radio" name="xpf" value="xls"><span>Excel (.xls)</span></label><label class="xp-chip"><input type="radio" name="xpf" value="csv"><span>CSV</span></label></div></div>`,
      foot: `<span class="small muted-text grow" id="xpCount"></span><button class="btn btn-ghost" data-close>ยกเลิก</button><button class="btn btn-primary" id="xpGo">${ic('download')}ดาวน์โหลด</button>`,
      onMount: (el, close) => {
        const q = (s) => el.querySelector(s), qa = (s) => [...el.querySelectorAll(s)];
        q(`[name=xpm][value=${st.mode}]`).checked = true; q(`[name=xpf][value=${st.fmt}]`).checked = true; if (q('#xpBy')) q('#xpBy').value = st.by;
        qa('[data-c]').forEach(x => x.checked = st.cols.has(+x.dataset.c));
        const upd = () => { q('#xpPick').hidden = st.mode !== 'pick'; const r = result(); const nr = r.length - 1, nc = r[0].length;
          q('#xpCount').textContent = `จะได้ ${nr} แถว × ${nc} คอลัมน์`; q('#xpGo').disabled = !nc;
          q('#xpSum').textContent = nr > 5 ? `แสดง 5 จาก ${nr} แถว` : '';
          q('#xpPrev').innerHTML = nc ? `<table class="tbl"><thead><tr>${r[0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${r.slice(1, 6).map(x => `<tr>${x.map(v => `<td>${esc(v ?? '')}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${nc}" class="muted-text">ไม่มีแถวที่ตรงเงื่อนไข</td></tr>`}</tbody></table>` : '<p class="small muted-text" style="padding:10px">เลือกอย่างน้อย 1 คอลัมน์</p>'; };
        const vals = () => { const box = q('#xpVals'); if (st.by === '') { box.innerHTML = ''; return; } const f = filt.find(f => f.i === +st.by); if (!st.vals) st.vals = new Set(f.vs);
          box.innerHTML = f.vs.map(v => `<label class="xp-chip"><input type="checkbox" data-v="${esc(v)}" ${st.vals.has(v) ? 'checked' : ''}><span>${esc(v || '(ว่าง)')} <small>${data.filter(r => String(r[f.i] ?? '') === v).length}</small></span></label>`).join('');
          qa('[data-v]').forEach(x => x.onchange = () => { x.checked ? st.vals.add(x.dataset.v) : st.vals.delete(x.dataset.v); upd(); }); };
        qa('[name=xpm]').forEach(x => x.onchange = () => { st.mode = x.value; upd(); });
        qa('[name=xpf]').forEach(x => x.onchange = () => { st.fmt = x.value; });
        qa('[data-c]').forEach(x => x.onchange = () => { x.checked ? st.cols.add(+x.dataset.c) : st.cols.delete(+x.dataset.c); upd(); });
        qa('[data-cols]').forEach(b => b.onclick = () => { qa('[data-c]').forEach(x => { x.checked = b.dataset.cols === 'all'; x.checked ? st.cols.add(+x.dataset.c) : st.cols.delete(+x.dataset.c); }); upd(); });
        if (q('#xpBy')) q('#xpBy').onchange = (e) => { st.by = e.target.value; st.vals = null; vals(); upd(); };
        q('#xpQ').oninput = (e) => { st.q = e.target.value; upd(); };
        q('#xpGo').onclick = () => { try { localStorage.setItem(key, JSON.stringify({ mode: st.mode, fmt: st.fmt, cols: head.filter((h, i) => st.cols.has(i)), by: st.by === '' ? '' : head[+st.by], vals: st.vals ? [...st.vals] : [] })); } catch (e) {}
          writeRows(name + (st.mode === 'pick' ? '-เลือกข้อมูล' : ''), result(), st.fmt); close(); };
        vals(); upd();
      } });
  }
  function parseCSV(text) {
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) { const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true; else if (c === ',' || c === '\t') { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else if (c !== '\r') cur += c; }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(r => r.some(v => v.trim() !== '')).map(r => r.map(v => v.trim().replace(/^﻿/, '')));
  }

  // ต้นแบบ: เก็บ PIN เป็นค่า hash (SHA-256) ในเบราว์เซอร์ ระบบจริงต้อง hash และตรวจที่ Server
  async function hashPin(id, pin) { if (!crypto?.subtle) return 'plain:' + id + ':' + pin; const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('spu-sc:' + id + ':' + pin)); return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join(''); }

  /* ---------- Data helpers ---------- */
  const D = () => window.DB;
  const student = (id) => D().students.find(s => s.id === id);
  const course = (id) => D().courses.find(c => c.id === id);
  const sname = (id) => student(id)?.name || '–';
  const courseStudents = (cid) => (D().enroll[cid] || []).map(student).filter(Boolean);
  const activeAssign = () => D().assignments.filter(a => !a.archived);
  const courseAssign = (cid, all = false) => D().assignments.filter(a => a.courseId === cid && (all || !a.archived)).sort((a, b) => a.order - b.order);
  const groupOf = (cid, sid) => (D().groups[cid] || []).find(g => g.members.includes(sid));
  function dateChip(d) { const x = new Date(d); if (isNaN(x)) return ''; return `<div class="date-chip one" title="${fmtDate(d)}"><b>${x.getDate()}</b> <span>${TH_M[x.getMonth()]}</span></div>`; }
  function gradeOf(pct, crit) { for (const g of ['A', 'B+', 'B', 'C+', 'C', 'D+', 'D']) if (pct >= crit[g]) return g; return 'F'; }
  function courseResult(cid) {
    const c = course(cid); const as = courseAssign(cid); const totalW = as.reduce((s, a) => s + a.weight, 0) || 1;
    return courseStudents(cid).map(s => {
      let sum = 0, complete = true; const parts = {};
      for (const a of as) { const v = D().scores[a.id]?.[s.id]; parts[a.id] = v; if (v == null) complete = false; else sum += (v / a.max) * a.weight; }
      const pct = (sum / totalW) * 100;
      return { s, parts, pct, complete, grade: complete ? gradeOf(pct, c.gradeCriteria) : null };
    });
  }

  /* ---------- Session ---------- */
  const SESS = 'spu-sc-session';
  const me = () => { try { return JSON.parse(sessionStorage.getItem(SESS)); } catch (e) { return null; } };

  /* ---------- Router ---------- */
  const routes = [];
  function route(pattern, handler, opts = {}) { const keys = []; const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$'); routes.push({ re, keys, handler, ...opts }); }
  function go(h) { location.hash = h; }
  let lastHash = location.hash;
  function render(e) {
    if (e && e.type === 'hashchange' && document.body.dataset.dirty) {
      if (!window.confirm('มีคะแนนที่แก้ไขแต่ยังไม่บันทึก ต้องการออกจากหน้านี้และทิ้งการแก้ไขหรือไม่')) { history.replaceState(null, '', lastHash || '#/'); return; }
    }
    delete document.body.dataset.dirty; lastHash = location.hash;
    const hash = location.hash.slice(1) || '/';
    const [path, qs] = hash.split('?');
    let query = {}; try { query = Object.fromEntries(new URLSearchParams(qs || '')); } catch (err) {}
    document.querySelectorAll('.modal-bg').forEach(m => m.remove());
    for (const r of routes) {
      const m = path.match(r.re);
      if (m) {
        const dec = (x) => { try { return decodeURIComponent(x); } catch (err) { return x; } }; const params = Object.fromEntries(r.keys.map((k, i) => [k, dec(m[i + 1])]));
        if (r.public) { document.body.classList.remove('nav-open'); $('#root').innerHTML = ''; r.handler($('#root'), params, query); window.scrollTo(0, 0); return; }
        if (!me()) { renderLogin(); return; }
        shell(r.nav || '', r.crumbs ? r.crumbs(params) : '');
        r.handler($('#view'), params, query);
        window.scrollTo(0, 0); const tb = document.querySelector('.tabs'), ta = tb && tb.querySelector('a.active'); if (ta) tb.scrollLeft = ta.offsetLeft - tb.offsetLeft - (tb.clientWidth - ta.offsetWidth) / 2;
        return;
      }
    }
    go('/');
  }
  window.addEventListener('hashchange', render); window.addEventListener('beforeunload', (e) => { if (document.body.dataset.dirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- Shell ---------- */
  const NAV = [
    ['หลัก', [['/', 'home', 'หน้าหลัก'], ['/courses', 'book', 'รายวิชาของฉัน'], ['/schedule', 'calendar', 'ตารางสอนและปฏิทิน'], ['/todo', 'tasks', 'งานที่ต้องดำเนินการ'], ['/communications', 'megaphone', 'ประกาศและการสื่อสาร'], ['/followups', 'user', 'นักศึกษาที่ต้องติดตาม'], ['/reports', 'chart', 'รายงานและสถิติ']]],
    ['พื้นที่เสริมการสอน', [['/tools', 'sparkles', 'กิจกรรมในชั้นเรียน'], ['/activities', 'ticket', 'ลงทะเบียนกิจกรรม'], ['/quizzes', 'award', 'แบบทดสอบทั่วไป'], ['/forms', 'form', 'แบบฟอร์มสำรวจ'], ['/portfolio', 'briefcase', 'แฟ้มสะสมผลงาน']]],
    ['ระบบ', [['/settings', 'settings', 'ตั้งค่า']]],
  ];
  function shell(active, crumbs) {
    const u = me();
    if (!$('#view')) {
      $('#root').innerHTML = `<div class="app"><aside class="sidebar" id="sidebar"><div class="brand"><div class="brand-mark">SPU</div><div><div class="brand-name">SmartClass</div><div class="brand-sub">Sripatum University</div></div></div><nav class="nav" id="nav" aria-label="เมนูหลัก"></nav><div class="sidebar-foot"><div class="avatar">${esc(u.name.replace('อ.', '').trim()[0])}</div><div><div class="who">${esc(u.name)}</div><div class="role">${u.role === 'admin' ? 'ผู้ดูแลระบบ' : 'อาจารย์'} · ${esc(u.id)}</div></div><button id="logout" title="ออกจากระบบ" aria-label="ออกจากระบบ">${ic('logout')}</button></div></aside><div class="overlay" id="overlay"></div><div class="main"><header class="topbar"><button class="menu-btn" id="menuBtn" aria-label="เปิดเมนู">${ic('menu')}</button><div class="crumbs" id="crumbs"></div><div class="spacer"></div><div class="top-actions" id="topActions"></div><button class="icon-btn m-search-btn" id="mSearch" aria-label="ค้นหา" title="ค้นหา">${ic('search')}</button><label class="search">${ic('search')}<input id="gsearch" placeholder="ค้นหารายวิชาหรือนักศึกษา" aria-label="ค้นหา"></label><button class="theme-btn" id="themeBtn" title="สลับโหมดมืด/สว่าง" aria-label="สลับโหมดมืด/สว่าง"></button></header><main class="content" id="view"></main></div></div>`;
      $('#logout').onclick = () => { sessionStorage.removeItem(SESS); location.hash = '/'; render(); };
      $('#menuBtn').onclick = () => document.body.classList.toggle('nav-open');
      $('#overlay').onclick = () => document.body.classList.remove('nav-open');
      $('#mSearch').onclick = () => { document.body.classList.toggle('ms-open'); if (document.body.classList.contains('ms-open')) setTimeout(() => $('#gsearch').focus(), 30); };
      $('#gsearch').addEventListener('blur', () => setTimeout(() => document.body.classList.remove('ms-open'), 150));
      $('#gsearch').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.value.trim()) go('/search?q=' + encodeURIComponent(e.target.value.trim())); });
    }
    $('#nav').innerHTML = NAV.map(([label, items]) => `<div class="nav-label">${label}</div>` + items.map(([h, i, t]) => `<a href="#${h}" class="${active === h ? 'active' : ''}">${ic(i)}<span>${t}</span></a>`).join('')).join('');
    // หัวข้อหน้าอยู่ที่แถบด้านบนจุดเดียว: เส้นทางระดับบน / ชื่อหน้า
    const last = ((crumbs || '').match(/<b>([\s\S]*?)<\/b>\s*$/) || [])[1];
    const trail = (crumbs || '').replace(/<b>[\s\S]*?<\/b>\s*$/, '').replace(/(\s*(<span>\s*\/\s*<\/span>|\/))+\s*$/, '').trim();
    $('#crumbs').dataset.trail = trail; setTitle(last || 'หน้าหลัก'); $('#topActions').innerHTML = '';
    $('#view').innerHTML = '';
    document.body.classList.remove('nav-open');
  }

  function setActions(html) { const el = document.getElementById('topActions'); if (el) el.innerHTML = html || ''; }
  function setTitle(title, back = '') {
    const cr = document.getElementById('crumbs'); if (!cr) return; const trail = cr.dataset.trail || '';
    cr.innerHTML = (back ? `<a class="back-btn top-back" href="#${back}" aria-label="ย้อนกลับ">${ic('arrowLeft')}</a>` : '') + (trail ? `<span class="trail">${trail}</span><span class="sep">/</span>` : '') + `<h1 class="top-title">${title}</h1>`;
    document.title = String(title).replace(/<[^>]+>/g, '') + ' · SPU SmartClass';
  }
  function pageHead({ eyebrow = '', title, sub = '', actions = '', back = '' }) {
    if (/^[A-Za-z][A-Za-z\s-]*$/.test(eyebrow)) eyebrow = ''; // ป้ายภาษาอังกฤษที่ซ้ำกับหัวข้อ
    setTitle(title, back); setActions(actions);
    return ''; // หัวข้ออยู่ที่แถบด้านบน ปุ่มดำเนินการอยู่มุมขวาของแถบ เนื้อหาเริ่มบนสุด
  }

  /* ---------- Login ---------- */
  function renderLogin() {
    const hr = new Date().getHours(); const greet = hr < 12 ? 'สวัสดีตอนเช้า' : hr < 17 ? 'สวัสดีตอนบ่าย' : 'สวัสดีตอนเย็น';
    const qrCells = Array.from({ length: 49 }, (_, i) => { const x = i % 7, y = (i / 7) | 0; const f = (x < 2 && y < 2) || (x > 4 && y < 2) || (x < 2 && y > 4); return `<i class="${f || ((i * 7 + 3) % 5 < 2) ? 'on' : ''}"></i>`; }).join('');
    $('#root').innerHTML = `<div class="login2">
    <section class="l2-art" aria-hidden="true">
      <div class="l2-grid"></div><div class="l2-glow"></div>
      <div class="l2-brand"><img class="l2-logo" src="img/spu-logo-white.svg" alt="มหาวิทยาลัยศรีปทุม"><div class="brand-mark l2-fallback">SPU</div><span class="l2-div"></span><div><div class="brand-name">SmartClass</div><div class="brand-sub l2-sub">ระบบห้องเรียนอัจฉริยะ</div></div></div>
      <div class="l2-hero">
                <h1>สอนได้เต็มที่<br><span>ระบบจัดการส่วนที่เหลือ</span></h1>
        <p>เช็กชื่อด้วย QR รับงาน ให้คะแนน และสรุปผลการเรียน รวมไว้ในที่เดียว</p>
      </div>
      <div class="l2-stage">
        <div class="l2-card l2-qr"><div class="l2-qrbox">${qrCells}</div><div><div class="l2-t">เช็กชื่อ สัปดาห์ที่ 5</div><div class="l2-s">BUS101 · เปิดรับอีก 12 นาที</div><div class="l2-meter"><i style="width:90%"></i></div><div class="l2-s"><b>38</b> / 42 คน</div></div></div>
        <div class="l2-card l2-chart"><div class="l2-t">การกระจายเกรด</div><div class="l2-bars">${[38, 62, 88, 70, 46, 24, 12].map((h, i) => `<span style="height:${h}%"><em>${['A', 'B+', 'B', 'C+', 'C', 'D+', 'D'][i]}</em></span>`).join('')}</div></div>
        <div class="l2-card l2-toast">${ic('checkCircle')}<div><div class="l2-t">ส่งงานแล้ว 39 จาก 42 คน</div><div class="l2-s">ใบงานที่ 1 · ตรวจครบแล้ว 31 งาน</div></div></div>
      </div>
      <ul class="l2-feat"><li>${ic('qr')}<span><b>QR ในคาบเรียน</b>เช็กชื่อและรับงานจากมือถือ</span></li><li>${ic('chart')}<span><b>คะแนนและเกรด</b>คำนวณและส่งออกได้ทันที</span></li><li>${ic('sparkles')}<span><b>เครื่องมือในชั้นเรียน</b>โพล วงล้อ เกม และอื่นๆ</span></li></ul>
    </section>
    <section class="l2-side">
      <div class="l2-mbrand"><img class="l2-logo" src="img/spu-logo.svg" alt="มหาวิทยาลัยศรีปทุม"><div class="brand-mark l2-fallback">SPU</div><span class="l2-div"></span><div><div class="brand-name">SmartClass</div><div class="brand-sub l2-sub">ระบบห้องเรียนอัจฉริยะ</div></div></div>
      <form class="l2-form" id="loginForm" novalidate>
        <div class="l2-hi">${greet}</div>
        <h2>เข้าสู่ระบบบุคลากร</h2>
        <p class="l2-lead">ใช้รหัสพนักงานและ PIN 6 หลักของคุณ</p>
        <div class="field"><label for="sid">รหัสพนักงาน</label><div class="l2-input">${ic('user')}<input class="input" id="sid" autocomplete="username" inputmode="text" value="6950175" spellcheck="false"></div></div>
        <div class="field"><label for="pin">PIN 6 หลัก</label><div class="l2-input">${ic('lock')}<input class="input pin-input" id="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password" placeholder="••••••"><button type="button" class="l2-eye" id="pinEye" aria-label="แสดง PIN" aria-pressed="false">${ic('eye')}</button></div>
          <div class="error-text" id="loginErr" role="alert"></div></div>
        <button class="btn btn-primary btn-lg l2-submit">เข้าสู่ระบบ ${ic('arrowRight')}</button>
        <p class="l2-help">${ic('info')}<span>เข้าครั้งแรกระบบจะให้ตั้ง PIN ใหม่ · ลืม PIN ติดต่อผู้ดูแลระบบ</span></p>
        <div class="l2-or"><span>สำหรับนักศึกษา</span></div>
        <p class="l2-student">ไม่ต้องเข้าสู่ระบบ สแกน QR จากอาจารย์เพื่อเช็กชื่อหรือส่งงาน หรือดูคะแนนของตัวเองที่ <a href="#/me">พอร์ทัลนักศึกษา</a></p>
      </form>
      <footer class="l2-foot">© มหาวิทยาลัยศรีปทุม · SPU SmartClass</footer>
    </section></div>`;
    $$('.l2-logo').forEach(img => { const ok = () => img.parentElement.classList.add('has-logo'); if (img.complete && img.naturalWidth) ok(); else img.addEventListener('load', ok); });
    $('#pinEye').onclick = () => { const i = $('#pin'); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; $('#pinEye').setAttribute('aria-pressed', String(show)); $('#pinEye').setAttribute('aria-label', show ? 'ซ่อน PIN' : 'แสดง PIN'); i.focus(); };
    setTimeout(() => { const i = $('#pin'); if (i && document.activeElement === document.body) i.focus(); }, 50);
    $('#loginForm').onsubmit = (e) => {
      e.preventDefault();
      const id = $('#sid').value.trim().toUpperCase(); const pin = $('#pin').value.trim();
      const u = D().staff.find(s => s.id === id);
      if (!u) { $('#loginErr').textContent = 'ไม่พบรหัสพนักงานนี้ ตรวจสอบตัวอักษรและตัวเลขอีกครั้ง'; return; }
      if (!/^\d{6}$/.test(pin)) { $('#loginErr').textContent = 'PIN ต้องเป็นตัวเลข 6 หลัก'; return; }
      const ok = (h) => { if (!h) { $('#loginErr').textContent = 'PIN ไม่ถูกต้อง กรุณาลองใหม่'; return; } sessionStorage.setItem(SESS, JSON.stringify(u)); render(); };
      if (u.pinHash) hashPin(u.pinId || u.id, pin).then(h => ok(h === u.pinHash)); else ok(pin === '123456');
    };
  }

  /* ---------- Dashboard ---------- */
  function upcoming() {
    const t = today(); const out = [];
    for (const a of activeAssign()) if (a.due >= t) out.push({ date: a.due, title: a.title, sub: course(a.courseId).code + ' · กำหนดส่ง', href: `#/course/${a.courseId}/assignments`, kind: 'due' });
    for (const c of D().courses) for (const p of D().plan[c.id]) if (p.date >= t) out.push({ date: p.date, title: 'สัปดาห์ที่ ' + p.week + ': ' + p.topic, sub: c.code + ' · คาบเรียน', href: `#/course/${c.id}/plan`, kind: 'class' });
    for (const a of D().activities) if (a.date >= t) out.push({ date: a.date, title: a.name, sub: 'กิจกรรม', href: `#/activities/${a.id}`, kind: 'act' });
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }
  function todoItems() {
    const out = [];
    for (const a of activeAssign()) {
      const ids = D().enroll[a.courseId]; const sc = D().scores[a.id] || {}; const sub = D().subs[a.id] || {};
      const pending = ids.filter(id => sub[id] && sc[id] == null).length;
      const missing = ids.filter(id => sc[id] == null).length;
      if (pending) out.push({ prio: 1, title: `ตรวจงาน “${a.title}”`, sub: `${course(a.courseId).code} · ส่งแล้วรอคะแนน ${pending} คน`, href: `#/course/${a.courseId}/scores?a=${a.id}`, badge: `<span class="badge b-warn">รอตรวจ ${pending}</span>` });
      else if (missing && missing < ids.length && a.due < today()) out.push({ prio: 2, title: `คะแนนยังไม่ครบ “${a.title}”`, sub: `${course(a.courseId).code} · ขาด ${missing} คน`, href: `#/course/${a.courseId}/scores?a=${a.id}`, badge: `<span class="badge b-blue">ไม่ครบ ${missing}</span>` });
    }
    for (const c of D().courses) { const unpub = D().materials[c.id].filter(m => !m.published).length; if (unpub) out.push({ prio: 3, title: 'สื่อที่ยังไม่เผยแพร่', sub: `${c.code} · ${unpub} รายการ`, href: `#/course/${c.id}/materials`, badge: `<span class="badge b-grey">ร่าง ${unpub}</span>` }); }
    return out.sort((a, b) => a.prio - b.prio);
  }
  const BANDS = ['linear-gradient(135deg,#2563C9,#12305A)', 'linear-gradient(135deg,#0E7C86,#0B3D4A)', 'linear-gradient(135deg,#5B4BC4,#241B5C)', 'linear-gradient(135deg,#B4532A,#5A2412)', 'linear-gradient(135deg,#2F7D4F,#123826)', 'linear-gradient(135deg,#8A3B7A,#3A1534)'];
  // สถานที่เรียน: อาคาร/ห้องของรายวิชา หรือห้องจากคาบสอนประจำสัปดาห์
  function courseLoc(c) {
    const b = (c.building || '').trim(), r = (c.room || '').trim();
    if (b || r) return [b && (/^[0-9A-Za-z]/.test(b) ? 'อาคาร ' + b : b), r && (/^[0-9]/.test(r) ? 'ห้อง ' + r : r)].filter(Boolean).join(' · ');
    return [...new Set((c.slots || []).map(s => (s.room || '').trim()).filter(Boolean))].join(', ');
  }
  function courseCard(c) {
    const n = D().enroll[c.id].length; const as = courseAssign(c.id);
    const filled = as.reduce((s, a) => s + Object.values(D().scores[a.id] || {}).filter(v => v != null).length, 0);
    const pct = Math.round(filled / (as.length * n || 1) * 100);
    const loc = courseLoc(c);
    return `<article class="card course-card" tabindex="0" data-href="#/course/${c.id}"><div class="course-band" style="background:${BANDS[(c.color || 0) % BANDS.length]}"><div class="cb-top"><span class="code">${esc(c.code)}</span><span class="sec">กลุ่ม ${esc(c.section)} · ${esc(c.term)}</span></div><h3 class="cb-name">${esc(c.name)}</h3></div><div class="course-body">${(c.status || 'เปิดสอน') === 'เปิดสอน' ? '' : `<span class="badge ${c.status === 'ร่าง' ? 'b-warn' : 'b-grey'}" style="align-self:flex-start">${esc(c.status)}</span>`}<div class="course-loc ${loc ? '' : 'none'}">${ic('pin')}<span>${loc ? esc(loc) : 'ยังไม่ระบุอาคาร/ห้องเรียน'}</span></div><div class="course-meta"><span>${ic('users')}${n} คน</span><span>${ic('clipboard')}${as.length} งาน</span><span>${ic('layers')}${esc(c.mode)}</span></div><div><div class="flex small muted-text" style="justify-content:space-between"><span>ความครบของคะแนน</span><b style="color:var(--ink)">${pct}%</b></div><div class="progress mt-s" style="margin-top:6px"><i style="width:${pct}%"></i></div></div></div></article>`;
  }
  function courseRow(c) {
    const n = D().enroll[c.id].length; const as = courseAssign(c.id);
    const filled = as.reduce((s, a) => s + Object.values(D().scores[a.id] || {}).filter(v => v != null).length, 0);
    const pct = Math.round(filled / (as.length * n || 1) * 100); const stt = c.status || 'เปิดสอน';
    return `<tr class="course-row" tabindex="0" data-href="#/course/${c.id}"><td><span class="course-dot" style="background:${BANDS[(c.color || 0) % BANDS.length]}"></span><b class="mono">${esc(c.code)}</b></td><td class="cr-name">${esc(c.name)}</td><td>${esc(c.section)}</td><td>${esc(c.term)}</td><td>${esc(c.mode)}</td><td class="num">${n}</td><td class="num">${as.length}</td><td class="cr-prog"><div class="progress"><i style="width:${pct}%"></i></div><span>${pct}%</span></td><td><span class="badge ${stt === 'เปิดสอน' ? 'b-ok' : stt === 'ร่าง' ? 'b-warn' : 'b-grey'}">${esc(stt)}</span></td></tr>`;
  }
  function courseTable(list) {
    return `<div class="card"><div class="table-wrap"><table class="tbl course-tbl"><thead><tr><th>รหัสวิชา</th><th>ชื่อรายวิชา</th><th>กลุ่ม</th><th>ภาคการศึกษา</th><th>รูปแบบ</th><th class="num">นักศึกษา</th><th class="num">งาน</th><th>ความครบของคะแนน</th><th>สถานะ</th></tr></thead><tbody>${list.map(courseRow).join('')}</tbody></table></div></div>`;
  }
  function bindCards(root) { $$('[data-href]', root).forEach(el => { el.onclick = () => location.hash = el.dataset.href.slice(1); el.onkeydown = (e) => { if (e.key === 'Enter') el.click(); }; }); }

  route('/', (v) => {
    const u = me(); const cs = D().courses; const stuCount = new Set(cs.flatMap(c => D().enroll[c.id])).size;
    const todos = todoItems(); const up = upcoming().slice(0, 6);
    const h = new Date().getHours(); const greet = h < 12 ? 'สวัสดีตอนเช้า' : h < 17 ? 'สวัสดีตอนบ่าย' : 'สวัสดีตอนเย็น';
    v.innerHTML = `<section class="hero"><div style="position:relative;z-index:1"><div class="gold-line"></div><h1>${greet}, ${esc(u.name)}</h1><p>ภาคการศึกษา 2/2569 · ${fmtDate(today())} · มีงานที่ต้องดำเนินการ ${todos.length} รายการ</p></div><div class="hero-stats"><div class="hero-stat"><b>${cs.length}</b><span>รายวิชา</span></div><div class="hero-stat"><b>${stuCount}</b><span>นักศึกษา</span></div><div class="hero-stat"><b>${D().assignments.length}</b><span>งานและการประเมิน</span></div></div></section>
    <div class="flex mb" style="justify-content:space-between"><h2>รายวิชาของฉัน</h2><a href="#/courses" class="small">ดูทั้งหมด ${ic('arrowRight')}</a></div>
    ${cs.length ? `<div class="grid g3 cards-3">${cs.map(courseCard).join('')}</div>` : `<section class="card start-card"><div class="start-main"><span class="start-ic">${ic('book')}</span><div><h3>เริ่มต้นใช้งานกับข้อมูลจริง</h3><p class="small muted-text mt-s">ยังไม่มีรายวิชา เริ่มจากเพิ่มรายวิชาที่สอนในภาคนี้ แล้วนำเข้ารายชื่อนักศึกษา</p></div><button class="btn btn-primary" data-add-course>${ic('plus')}เพิ่มรายวิชาแรก</button></div><ol class="start-steps"><li><b>1</b><span>เพิ่มรายวิชา<small>รหัสวิชา ชื่อวิชา กลุ่มเรียน และวันเวลาเรียน</small></span></li><li><b>2</b><span>นำเข้ารายชื่อนักศึกษา<small>จากไฟล์ CSV / Excel ในแท็บผู้เรียน</small></span></li><li><b>3</b><span>สร้างงานและลงคะแนน<small>เช็กชื่อและรับงานผ่าน QR ได้ทันที</small></span></li></ol></section>`}
    <div class="grid g2 mt">
      <section class="card"><div class="card-head">${ic('tasks')}<h3>งานที่ต้องดำเนินการ</h3><a href="#/todo" class="small">ทั้งหมด</a></div><ul class="list">${todos.slice(0, 5).map(t => `<li><div class="grow"><div class="t"><a href="${t.href}">${esc(t.title)}</a></div><div class="s">${esc(t.sub)}</div></div>${t.badge}</li>`).join('') || '<li class="muted-text">ไม่มีงานค้าง</li>'}</ul></section>
      <section class="card"><div class="card-head">${ic('clock')}<h3>ตารางสอนวันนี้</h3><a href="#/schedule" class="small">ตารางสอน</a></div><ul class="list">${(window.SC.itemsOn ? window.SC.itemsOn(today()) : []).map(i => `<li><div class="date-chip one tm-chip"><b>${i.allDay ? 'ทั้งวัน' : i.start}</b>${i.allDay ? '' : `<span>–${i.end}</span>`}</div><div class="grow"><div class="t">${i.href ? `<a href="${i.href}">${esc(i.title)}</a>` : esc(i.title)}</div><div class="s">${esc(i.sub || '')}</div></div></li>`).join('') || '<li class="muted-text small">วันนี้ไม่มีคาบสอนหรือกิจกรรม</li>'}</ul><div class="card-head" style="border-top:1px solid var(--line-soft)">${ic('calendar')}<h3>กำหนดการถัดไป</h3><a href="#/schedule?v=list" class="small">ทั้งหมด</a></div><ul class="list">${up.map(e => `<li>${dateChip(e.date)}<div class="grow up-t"><a href="${e.href}">${e.kind !== 'act' ? `<span class="up-code">${esc(e.sub.split(' · ')[0])}</span>` : ''}${esc(e.title)}</a></div>${e.kind === 'due' ? '<span class="badge b-warn">ส่งงาน</span>' : e.kind === 'act' ? '<span class="badge b-blue">กิจกรรม</span>' : '<span class="badge b-grey">คาบเรียน</span>'}</li>`).join('') || '<li class="muted-text">ไม่มีกำหนดการ</li>'}</ul></section>
    </div>`;
    bindCards(v);
  }, { nav: '/', crumbs: () => '<b>หน้าหลัก</b>' });


  /* ปุ่มสลับมุมมองการ์ด/แถว ใช้ร่วมกันทุกหน้า (จำค่าแยกตามหน้า) */
  const VKEY = { courses: 'spu-sc-courseview', portfolio: 'spu-sc-pfview' };
  const vStore = (k) => VKEY[k] || 'spu-sc-view-' + k;
  const viewOf = (k) => localStorage.getItem(vStore(k)) === 'list' ? 'list' : 'grid';
  const viewToggle = (k) => { const vw = viewOf(k); return `<div class="seg view-toggle" role="group" aria-label="รูปแบบการแสดงผล" data-vkey="${k}"><button type="button" data-view="grid" class="${vw === 'grid' ? 'on' : ''}" aria-pressed="${vw === 'grid'}" title="แสดงแบบการ์ด">${ic('viewGrid')}<span>การ์ด</span></button><button type="button" data-view="list" class="${vw === 'list' ? 'on' : ''}" aria-pressed="${vw === 'list'}" title="แสดงแบบแถว">${ic('viewList')}<span>แถว</span></button></div>`; };
  const bindView = (root, redraw) => (root || document).querySelectorAll('[data-vkey] [data-view]').forEach(b => b.onclick = () => { localStorage.setItem(vStore(b.closest('[data-vkey]').dataset.vkey), b.dataset.view); redraw(); });
  const viewBar = (k, left = '') => `<div class="flex mb view-bar">${left}<div class="spacer"></div>${viewToggle(k)}</div>`;

  route('/courses', (v, p, q) => {
    const f = q.st || 'เปิดสอน'; const st = (c) => c.status || 'เปิดสอน'; const n = (k) => D().courses.filter(c => k === 'all' || st(c) === k).length; const list = D().courses.filter(c => f === 'all' || st(c) === f); const view = localStorage.getItem('spu-sc-courseview') === 'list' ? 'list' : 'grid';
    v.innerHTML = pageHead({ eyebrow: 'Courses', title: 'รายวิชาของฉัน', sub: 'รายวิชาที่ได้รับมอบหมาย แยกตามสถานะรายวิชา', actions: `<button class="btn btn-primary" id="addCourse">${ic('plus')}เพิ่มรายวิชา</button>` }) + `<div class="flex mb"><div class="seg">${[['เปิดสอน', 'เปิดสอน'], ['ร่าง', 'ร่าง'], ['ปิดรายวิชา', 'ปิดแล้ว'], ['all', 'ทั้งหมด']].map(([k, t]) => `<a class="btn btn-sm ${f === k ? 'btn-primary' : 'btn-ghost'}" style="border:0" href="#/courses?st=${encodeURIComponent(k)}">${t} (${n(k)})</a>`).join('')}</div><div class="spacer"></div>${viewToggle('courses')}</div>${!list.length ? `<div class="card card-pad"><div class="empty">${ic('book')}${D().courses.length ? '<p>ไม่มีรายวิชาในสถานะนี้</p>' : `<h3>ยังไม่มีรายวิชา</h3><p class="mt-s">เพิ่มรายวิชาที่สอนในภาคนี้เพื่อเริ่มใช้งาน</p><button class="btn btn-primary mt" data-add-course>${ic('plus')}เพิ่มรายวิชา</button>`}</div></div>` : view === 'list' ? courseTable(list) : `<div class="grid g3 cards-3">${list.map(courseCard).join('')}</div>`}`;
    bindCards(v);
    bindView(v, render);
    $('#addCourse').onclick = () => window.SC.courseForm();
  }, { nav: '/courses', crumbs: () => '<b>รายวิชาของฉัน</b>' });

  route('/todo-legacy', (v) => {
    const t = todoItems();
    v.innerHTML = pageHead({ eyebrow: 'To-do', title: 'งานที่ต้องดำเนินการ', sub: 'รวมงานรอตรวจ คะแนนไม่ครบ และสื่อที่ยังไม่เผยแพร่จากทุกรายวิชา' }) + `<section class="card"><ul class="list">${t.map(x => `<li><div class="icon-chip">${ic('clipboard')}</div><div class="grow"><div class="t"><a href="${x.href}">${esc(x.title)}</a></div><div class="s">${esc(x.sub)}</div></div>${x.badge}<a class="btn btn-ghost btn-sm" href="${x.href}">เปิด</a></li>`).join('') || `<li><div class="empty grow">${ic('checkCircle')}<p>ไม่มีงานค้าง</p></div></li>`}</ul></section>`;
  }, { nav: '/todo', crumbs: () => '<b>งานที่ต้องดำเนินการ</b>' });

  route('/calendar', (v, p, q) => {
    const base = q.m ? new Date(q.m + '-01T00:00') : new Date(); base.setDate(1);
    const y = base.getFullYear(), m = base.getMonth(); const startDow = base.getDay(); const days = new Date(y, m + 1, 0).getDate();
    const ev = {}; const all = [...upcoming(), ...activeAssign().map(a => ({ date: a.due, title: a.title, kind: 'due', href: `#/course/${a.courseId}/assignments` })), ...D().courses.flatMap(c => D().plan[c.id].map(pl => ({ date: pl.date, title: c.code + ' ' + pl.topic, kind: 'class', href: `#/course/${c.id}/plan` })))];
    const seen = new Set(); for (const e of all) { const k = e.date + e.title; if (seen.has(k)) continue; seen.add(k); (ev[e.date] = ev[e.date] || []).push(e); }
    const mk = (d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const prev = new Date(y, m - 1, 1), next = new Date(y, m + 1, 1); const ym = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    let cells = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map(d => `<div class="dow">${d}</div>`).join('');
    for (let i = 0; i < startDow; i++) cells += '<div class="muted"></div>';
    for (let d = 1; d <= days; d++) { const k = mk(d); cells += `<div class="${k === today() ? 'today' : ''}"><span class="d">${d}</span>${(ev[k] || []).slice(0, 3).map(e => `<a class="ev ${e.kind === 'due' ? 'due' : ''}" href="${e.href}" title="${esc(e.title)}">${esc(e.title)}</a>`).join('')}${(ev[k] || []).length > 3 ? `<span class="small muted-text">+${ev[k].length - 3}</span>` : ''}</div>`; }
    v.innerHTML = pageHead({ eyebrow: 'Calendar', title: 'ปฏิทิน', sub: 'คาบเรียน กำหนดส่งงาน และกิจกรรม', actions: `<a class="btn btn-ghost" href="#/calendar?m=${ym(prev)}">${ic('arrowLeft')}</a><span class="btn btn-soft" style="cursor:default">${TH_MF[m]} ${y + 543}</span><a class="btn btn-ghost" href="#/calendar?m=${ym(next)}">${ic('arrowRight')}</a>` }) + `<section class="card" style="overflow:hidden"><div class="cal">${cells}</div></section><div class="row mt small muted-text"><span class="ev" style="display:inline-block">คาบเรียน/กิจกรรม</span><span class="ev due" style="display:inline-block">กำหนดส่งงาน</span></div>`;
  }, { nav: '/schedule', crumbs: () => '<a href="#/schedule">ตารางสอนและปฏิทิน</a> / <b>รายเดือน</b>' });

  route('/search', (v, p, q) => {
    const s = (q.q || '').toLowerCase();
    const cs = D().courses.filter(c => (c.code + c.name).toLowerCase().includes(s));
    const st = D().students.filter(x => (x.id + x.name).toLowerCase().includes(s)).slice(0, 50);
    v.innerHTML = pageHead({ title: `ผลการค้นหา “${esc(q.q)}”` }) + `<div class="grid g2"><section class="card"><div class="card-head"><h3>รายวิชา (${cs.length})</h3></div><ul class="list">${cs.map(c => `<li><a href="#/course/${c.id}">${esc(c.code)} ${esc(c.name)}</a></li>`).join('') || '<li class="muted-text">ไม่พบ</li>'}</ul></section><section class="card"><div class="card-head"><h3>นักศึกษา (${st.length})</h3></div><ul class="list">${st.map(x => { const cid = D().courses.find(c => D().enroll[c.id].includes(x.id))?.id; return `<li><span class="mono muted-text">${x.id}</span><a href="#/course/${cid}/student/${x.id}">${esc(x.name)}</a></li>`; }).join('') || '<li class="muted-text">ไม่พบ</li>'}</ul></section></div>`;
  }, { crumbs: () => '<b>ค้นหา</b>' });

  route('/settings-legacy', (v) => {
    const u = me();
    v.innerHTML = pageHead({ eyebrow: 'Settings', title: 'ตั้งค่า', sub: 'ตั้งค่าตามสิทธิ์ของผู้ใช้' }) + `<div class="grid g2">
      <section class="card card-pad"><h3 class="mb">บัญชีผู้ใช้</h3><div class="field"><label>ชื่อ</label><input class="input" value="${esc(u.name)}" disabled></div><div class="field"><label>รหัสพนักงาน</label><input class="input" value="${esc(u.id)}" disabled></div><div class="field"><label>บทบาท</label><input class="input" value="${u.role === 'admin' ? 'ผู้ดูแลระบบ' : 'อาจารย์'}" disabled></div><button class="btn btn-ghost" id="chPin">${ic('lock')}เปลี่ยน PIN</button></section>
      <section class="card card-pad"><h3 class="mb">การยืนยันตัวตนนักศึกษา</h3><div class="field"><label>โหมดการส่งงานและเช็กชื่อ</label><select class="input" ${u.role !== 'admin' ? 'disabled' : ''}><option>รหัสนักศึกษา + ยืนยันชื่อ (ใช้อยู่)</option><option disabled>OTP อีเมลมหาวิทยาลัย + PIN (รอการตั้งค่าอีเมล)</option></select><div class="help">โหมด OTP เปิดได้หลังยืนยันโดเมนอีเมลและการส่งจริงผ่านแล้ว</div></div><div class="note">การยืนยันด้วยชื่ออย่างเดียวมีระดับความน่าเชื่อถือต่ำกว่าการยืนยันผ่านอีเมลมหาวิทยาลัย</div></section>
      ${u.role === 'admin' ? `<section class="card span2"><div class="card-head"><h3>บุคลากรและสิทธิ์รายวิชา</h3><button class="btn btn-soft btn-sm">${ic('plus')}เพิ่มบุคลากร</button></div><div class="table-wrap"><table class="tbl"><thead><tr><th>รหัส</th><th>ชื่อ</th><th>บทบาท</th><th>รายวิชาที่ได้รับมอบหมาย</th><th></th></tr></thead><tbody>${D().staff.map(s => `<tr><td class="mono">${s.id}</td><td>${esc(s.name)}</td><td>${s.role === 'admin' ? '<span class="badge b-blue">ผู้ดูแลระบบ</span>' : '<span class="badge b-grey">อาจารย์</span>'}</td><td>${s.courses.map(c => course(c).code).join(', ')}</td><td class="num"><button class="btn btn-ghost btn-sm">กู้คืนบัญชี</button></td></tr>`).join('')}</tbody></table></div></section>` : ''}
      <section class="card card-pad span2"><div class="flex" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><div><h3>ประวัติการเปลี่ยนแปลงคะแนน</h3><p class="muted-text small mt-s">ดูว่าใครแก้คะแนนของใคร เมื่อไร จากค่าเท่าไรเป็นเท่าไร</p></div><a class="btn btn-soft" href="#/settings/audit">${ic('clock')}เปิดประวัติคะแนน</a></div></section>
      <section class="card card-pad span2"><h3>ข้อมูลตัวอย่าง</h3><p class="muted-text small mt-s">เว็บต้นแบบนี้เก็บข้อมูลไว้ในเบราว์เซอร์ (localStorage) กดปุ่มด้านล่างเพื่อล้างการเปลี่ยนแปลงและเริ่มจากข้อมูลตัวอย่างใหม่</p><button class="btn btn-danger mt-s" id="resetData">${ic('trash')}รีเซ็ตข้อมูลตัวอย่าง</button></section></div>`;
    $('#resetData').onclick = async () => { if (await confirmBox('รีเซ็ตข้อมูล', 'ข้อมูลที่แก้ไขทั้งหมดในเบราว์เซอร์นี้จะถูกแทนด้วยข้อมูลตัวอย่าง ต้องการดำเนินการต่อหรือไม่', 'รีเซ็ต')) { window.resetDB(); toast('รีเซ็ตข้อมูลแล้ว'); render(); } };
    $('#chPin').onclick = () => toast('ต้นแบบ: การเปลี่ยน PIN ต้องทำผ่าน Server', 'err');
  }, { nav: '/settings', crumbs: () => '<b>ตั้งค่า</b>' });

  /* expose */
  // ---- จัดคอลัมน์ตารางให้สมดุลอัตโนมัติ (ทุกหน้า) ----
  // คอลัมน์ข้อความยาว (ชื่อ หัวข้อ) ได้พื้นที่ที่เหลือ ชิดซ้าย
  // คอลัมน์สั้น (ตัวเลข วันที่ ป้ายสถานะ ประเภท ปุ่มจัดการ) กว้างพอดีเนื้อหาและจัดกึ่งกลาง
  const TIDY_SKIP = '.score-tbl,.multi-tbl,.no-tidy';
  const CONTENT_HEAD = /ชื่อ|หัวข้อ|รายการ|หมายเหตุ|รายละเอียด|คำถาม|ข้อความ|กิจกรรม|คำอธิบาย|เนื้อหา/;
  const SHORT_HEAD = /^(เช็กชื่อ|สถานะ|ประเภท|วันที่|สัปดาห์|ลำดับ|หมวด|กลุ่ม|กลุ่มงาน)$/;
  function tidyTable(t) {
    const head = t.tHead?.rows[0]; const body = t.tBodies[0]; if (!head || !body) return;
    // ป้ายชื่อคอลัมน์ในแต่ละช่อง ใช้ตอนแสดงเป็นการ์ดบนมือถือ
    const lbl = [...head.cells].map(th => th.dataset.label ?? th.textContent.replace(/[▲▼↑↓⇅]/g, '').trim()); [...body.rows].forEach(r => { if (r.cells.length === lbl.length) [...r.cells].forEach((c, i) => { if (c.dataset.label !== lbl[i]) c.dataset.label = lbl[i]; }); });
    if (t.matches(TIDY_SKIP)) return;
    const ths = [...head.cells]; if (ths.some(th => th.colSpan > 1)) return;
    const rows = [...body.rows].filter(r => r.cells.length === ths.length); if (!rows.length) return;
    const sig = ths.length + ':' + rows.length + ':' + body.textContent.length; if (t.dataset.tidy === sig) return; t.dataset.tidy = sig;
    const lineLen = (c) => Math.max(0, ...(c.innerText || c.textContent).split('\n').map(s => s.trim().length));
    const inCtrl = (c) => [...c.querySelectorAll('button,a.btn,.icon-btn')].reduce((n, x) => n + x.textContent.trim().length, 0);
    const info = ths.map((th, i) => {
      const cells = rows.map(r => r.cells[i]); const txt = cells.map(c => c.textContent.trim()).filter(Boolean);
      const maxLen = Math.max(0, ...cells.map(lineLen)), avg = txt.reduce((n, s) => n + s.length, 0) / (txt.length || 1);
      const ctrls = cells.every(c => !c.textContent.trim() || (c.querySelector('button,a.btn,.icon-btn,input,select') && (lineLen(c) <= 14 || inCtrl(c) >= c.textContent.trim().length - 2)));
      const badgeOnly = txt.length && cells.every(c => { const s = c.textContent.trim(); const bd = c.querySelector('.badge'); return !s || /^[–-]$/.test(s) || (bd && bd.textContent.trim() === s); });
      const compact = txt.length && txt.every(s => /^[\d:.,\s–\-\/%@_+()a-z]+$/i.test(s.replace(/น\.|ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.|จาก|คน|ข้อ|นาที/g, '')));
      let k;
      if (!th.textContent.trim() && !txt.length) k = 'tiny';
      else if (cells.every(c => c.querySelector('input[type=checkbox]') && !c.textContent.trim())) k = 'tiny';
      else if (cells.some(c => c.querySelector('input:not([type=checkbox]):not([type=radio]),select,textarea'))) k = 'field';
      else if (ctrls && cells.some(c => c.querySelector('button,.icon-btn,a.btn'))) k = 'act';
      else if (SHORT_HEAD.test(th.textContent.trim()) && maxLen <= 24) k = 'short';
      else if (i === 0 && !/^\d+$/.test(txt[0] || '')) k = 'text';
      else if (CONTENT_HEAD.test(th.textContent) && !badgeOnly) k = 'text';
      else if (badgeOnly && i > 0) k = 'short';
      else if ((maxLen <= 22 || (compact && maxLen <= 34)) && th.textContent.trim().length <= 22) k = 'short';
      else k = 'text';
      const plain = Math.max(0, ...cells.map(c => { let n = lineLen(c); c.querySelectorAll('.badge,button').forEach(x => n -= x.textContent.trim().length); return n; }));
      return { k, avg, maxLen: plain };
    });
    // ให้คอลัมน์ข้อความหลักเพียงคอลัมน์เดียวรับพื้นที่ที่เหลือ คอลัมน์ข้อความอื่นกว้างพอดีเนื้อหา
    const texts = info.map((x, i) => x.k === 'text' ? i : -1).filter(i => i >= 0);
    const content = texts.filter(i => CONTENT_HEAD.test(ths[i].textContent));
    if (content.length) texts.forEach(i => { if (!content.includes(i) && info[i].avg <= 40) info[i].k = 'text2'; });
    else if (texts.length > 1) { const main = texts.reduce((m, i) => info[i].avg > info[m].avg ? i : m, texts[0]); texts.forEach(i => { if (i !== main && info[i].avg <= 40) info[i].k = 'text2'; }); }
    ths.forEach((th, i) => { const k = info[i].k; [th, ...rows.map(r => r.cells[i])].forEach(c => { c.classList.remove('tc-short', 'tc-act', 'tc-tiny', 'tc-text', 'tc-text2', 'tc-field'); c.classList.add('tc-' + k); }); });
    // ไม่มีคอลัมน์ข้อความยาว (เช่น ตารางรายชื่อ) ให้กระจายพื้นที่ว่างให้ทุกคอลัมน์ แทนที่จะไปกองที่คอลัมน์ชื่อคอลัมน์เดียว
    t.classList.toggle('even', info.every(x => !/^text/.test(x.k) || x.maxLen <= 42));
    t.classList.add('tidy');
  }
  let tidyQ = 0; const tidyAll = () => { tidyQ = 0; document.querySelectorAll('table.tbl').forEach(tidyTable); };
  new MutationObserver(() => { if (!tidyQ) tidyQ = requestAnimationFrame(tidyAll); }).observe(document.getElementById('root') || document.body, { childList: true, subtree: true });

  window.SC = { viewOf, viewToggle, bindView, viewBar, dateChip, courseLoc, ic, $, $$, esc, fmtDate, fmtTime, fmtDT, today, uid, nowLocal, toast, modal, confirmBox, qrSVG, qrModal, baseURL, download, toCSV, toXLS, exportRows, parseCSV,
    D, student, course, sname, courseStudents, courseAssign, activeAssign, hashPin, todoItems, groupOf, gradeOf, courseResult, me, route, go, render, pageHead, bindCards, setTitle, setActions, TH_M, TH_MF, save: () => window.saveDB() };
  document.addEventListener('DOMContentLoaded', render);
})();
