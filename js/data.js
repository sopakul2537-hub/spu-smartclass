/* ข้อมูลตัวอย่างและที่เก็บข้อมูล (localStorage) — ต้นแบบหน้าเว็บ ไม่ใช่ฐานข้อมูลจริง */
(function () {
  const KEY = 'spu-smartclass-v1';

  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  const R = rng(2569);
  const pick = (a) => a[Math.floor(R() * a.length)];

  const FIRST = ['กิตติพัฒน์','ณัฐธิดา','ธนวัฒน์','พิมพ์ชนก','ศุภกร','วรรณิศา','ภูมิพัฒน์','ปุณยวีร์','อัครพล','ชนิดาภา','จิรายุ','กมลชนก','ธีรภัทร','สุพิชชา','ณภัทร','เบญญาภา','รัชชานนท์','อริสา','ปฏิภาณ','ชญานิศ','ภาณุวัฒน์','ศิริกาญจน์','ธนกฤต','ปวีณ์ธิดา','วชิรวิทย์','กัญญาณัฐ','นนทพัทธ์','พัชราภา','สิรวิชญ์','ณิชาภัทร'];
  const LAST = ['ศรีสุวรรณ','วงศ์ประเสริฐ','ทองคำ','แสงอรุณ','บุญมี','จันทร์เพ็ญ','รุ่งเรืองกิจ','พรหมวงศ์','สุขสวัสดิ์','ชัยมงคล','ธนาภิรักษ์','เกียรติไพบูลย์','อินทรสุวรรณ','ประเสริฐวงศ์','มณีรัตน์','สมบูรณ์ชัย','ศักดิ์สิทธิ์','วัฒนกุล','เจริญสุข','กาญจนวงศ์'];

  function makeStudents(prefix, n) {
    const out = [];
    for (let i = 1; i <= n; i++) {
      const id = prefix + String(i).padStart(4, '0');
      out.push({ id, name: pick(FIRST) + ' ' + pick(LAST), email: id + '@spumail.net', phone: '08' + Math.floor(10000000 + R() * 89999999) });
    }
    return out;
  }

  function seed() {
    const s1 = makeStudents('6601', 42);
    const s2 = makeStudents('6702', 36);
    const s3 = makeStudents('6503', 28);
    const students = [...s1, ...s2, ...s3];

    const gradeCriteria = { A: 80, 'B+': 75, B: 70, 'C+': 65, C: 60, 'D+': 55, D: 50 };
    const courses = [
      { id: 'c1', code: 'BUS101', name: 'หลักการจัดการธุรกิจสมัยใหม่', term: '2/2569', section: '01', mode: 'ออนไซต์', start: '2026-11-09', end: '2027-03-06', status: 'เปิดสอน', gradeCriteria: { ...gradeCriteria }, color: 0 },
      { id: 'c2', code: 'MKT205', name: 'การตลาดดิจิทัลและการสื่อสารแบรนด์', term: '2/2569', section: '02', mode: 'ผสมผสาน', start: '2026-11-10', end: '2027-03-07', status: 'เปิดสอน', gradeCriteria: { ...gradeCriteria }, color: 1 },
      { id: 'c3', code: 'MGT340', name: 'การจัดการเชิงกลยุทธ์', term: '2/2569', section: '01', mode: 'ออนไลน์', start: '2026-11-12', end: '2027-03-09', status: 'เปิดสอน', gradeCriteria: { ...gradeCriteria }, color: 2 },
    ];
    const enroll = { c1: s1.map(s => s.id), c2: s2.map(s => s.id), c3: s3.map(s => s.id) };

    const groups = {};
    for (const c of courses) {
      const ids = enroll[c.id]; const per = 6; const gs = [];
      for (let i = 0; i < ids.length; i += per) gs.push({ id: c.id + '-g' + (gs.length + 1), name: 'กลุ่ม ' + (gs.length + 1), members: ids.slice(i, i + per) });
      groups[c.id] = gs;
    }

    const topics = ['แนะนำรายวิชาและข้อตกลงการเรียน', 'สภาพแวดล้อมทางธุรกิจ', 'การวางแผนและการกำหนดเป้าหมาย', 'โครงสร้างองค์การ', 'ภาวะผู้นำและแรงจูงใจ', 'การสื่อสารในองค์การ', 'กรณีศึกษาธุรกิจไทย', 'สอบกลางภาค', 'การควบคุมและการวัดผล', 'นวัตกรรมและการเปลี่ยนแปลง', 'จริยธรรมทางธุรกิจ', 'การจัดการทรัพยากรมนุษย์', 'ธุรกิจดิจิทัล', 'นำเสนอโครงงานกลุ่ม', 'ทบทวนเนื้อหา', 'สอบปลายภาค'];
    const plan = {};
    for (const c of courses) {
      const start = new Date(c.start);
      plan[c.id] = topics.map((t, i) => {
        const d = new Date(start); d.setDate(d.getDate() + i * 7);
        return { id: c.id + '-w' + (i + 1), week: i + 1, date: d.toISOString().slice(0, 10), topic: t, activity: i === 7 ? 'สอบกลางภาค' : i === 15 ? 'สอบปลายภาค' : i % 3 === 1 ? 'ใบงาน/กิจกรรมกลุ่ม' : 'บรรยายและอภิปราย', media: i % 2 === 0 ? 'สไลด์บทที่ ' + (i + 1) : 'วิดีโอประกอบ', status: i < 4 ? 'สอนแล้ว' : 'วางแผน' };
      });
    }

    const assignments = [];
    const subs = {}; const scores = {}; const notes = {};
    const tmpl = [
      { title: 'ใบงานที่ 1 วิเคราะห์สภาพแวดล้อมธุรกิจ', type: 'individual', max: 10, mode: 'link', weight: 10 },
      { title: 'แบบทดสอบย่อยบทที่ 1–3', type: 'individual', max: 20, mode: 'link', weight: 15 },
      { title: 'รายงานกลุ่ม: แผนธุรกิจเบื้องต้น', type: 'group', max: 30, mode: 'file', weight: 25 },
      { title: 'สอบกลางภาค', type: 'individual', max: 50, mode: 'none', weight: 20 },
      { title: 'โครงงานนำเสนอปลายภาค', type: 'group', max: 30, mode: 'file', weight: 30 },
    ];
    for (const c of courses) {
      tmpl.forEach((t, i) => {
        const id = c.id + '-a' + (i + 1);
        const due = new Date(c.start); due.setDate(due.getDate() + 14 + i * 21);
        assignments.push({ id, courseId: c.id, order: i, title: t.title, type: t.type, max: t.max, weight: t.weight, submitMode: t.mode, due: due.toISOString().slice(0, 10), desc: 'อ่านโจทย์ให้ครบ จัดทำตามรูปแบบที่กำหนด และส่งภายในวันเวลาที่ระบุ ส่งซ้ำได้ก่อนกำหนดส่ง โดยระบบเก็บฉบับล่าสุด', allowResubmit: true });
        subs[id] = {}; scores[id] = {}; notes[id] = {};
        const graded = c.id !== 'c3' || i < 3;
        for (const sid of enroll[c.id]) {
          if (i < 3 && t.mode !== 'none' && R() < 0.9) subs[id][sid] = { link: 'https://drive.example.com/file/' + sid + '-' + (i + 1), at: due.toISOString() };
          if (graded) {
            const r = R();
            scores[id][sid] = r < (i === 4 ? 0.03 : 0.015) ? null : r < 0.035 ? 0 : Math.round((0.45 + R() * 0.55) * t.max * 2) / 2;
          }
        }
      });
    }

    const materials = {};
    const announcements = {};
    for (const c of courses) {
      materials[c.id] = [
        { id: c.id + '-m1', cat: 'สไลด์', title: 'สไลด์บทที่ 1 แนะนำรายวิชา', url: '#', published: true },
        { id: c.id + '-m2', cat: 'เอกสาร', title: 'แผนการสอนและเกณฑ์การให้คะแนน (PDF)', url: '#', published: true },
        { id: c.id + '-m3', cat: 'วิดีโอ', title: 'วิดีโอ: การวิเคราะห์ SWOT แบบเข้าใจง่าย', url: '#', published: true },
        { id: c.id + '-m4', cat: 'ลิงก์', title: 'ฐานข้อมูลบทความวิชาการของมหาวิทยาลัย', url: '#', published: false },
      ];
      announcements[c.id] = [
        { id: c.id + '-n1', title: 'เลื่อนกำหนดส่งใบงานที่ 1', body: 'ขยายเวลาส่งใบงานที่ 1 ออกไปอีก 3 วัน เนื่องจากระบบเครือข่ายขัดข้อง', date: '2026-11-28', published: true },
        { id: c.id + '-n2', title: 'แบ่งกลุ่มโครงงานเรียบร้อยแล้ว', body: 'ตรวจสอบรายชื่อกลุ่มได้ที่เมนูนักศึกษา', date: '2026-11-20', published: true },
      ];
    }

    const rounds = [];
    for (const c of courses) {
      for (let w = 1; w <= 4; w++) {
        const p = plan[c.id][w - 1];
        const rec = {};
        for (const sid of enroll[c.id]) {
          const r = R();
          if (r < 0.86) rec[sid] = { status: 'present', at: p.date + 'T09:0' + Math.floor(R() * 9) + ':00', by: 'self' };
          else if (r < 0.93) rec[sid] = { status: 'late', at: p.date + 'T09:2' + Math.floor(R() * 9) + ':00', by: 'self' };
          else if (r < 0.96) rec[sid] = { status: 'leave', at: p.date + 'T10:00:00', by: 'อ.ศศิธร', reason: 'ลาป่วย' };
        }
        rounds.push({ id: c.id + '-r' + w, courseId: c.id, week: w, date: p.date, name: 'สัปดาห์ที่ ' + w + ' ช่วงเช้า', open: p.date + 'T09:00', close: p.date + 'T09:30', records: rec });
      }
    }

    const activities = [
      { id: 'act1', name: 'สัมมนา “ผู้ประกอบการรุ่นใหม่ในยุค AI”', courseCode: 'BUS101', courseName: 'หลักการจัดการธุรกิจสมัยใหม่', date: '2026-12-10', start: '2026-12-10T13:00', end: '2026-12-10T16:00', source: 'self', roster: [], regs: [{ id: '66010003', name: s1[2].name, at: '2026-12-10T13:05', by: 'self' }] },
      { id: 'act2', name: 'Workshop การเขียนแผนการตลาด', courseCode: '', courseName: '', date: '2026-12-18', start: '2026-12-18T09:00', end: '2026-12-18T12:00', source: 'import', roster: s2.slice(0, 20).map(s => ({ id: s.id, name: s.name })), regs: [] },
    ];

    const forms = [
      { id: 'f1', title: 'แบบประเมินความพึงพอใจต่อรายวิชา', quiz: false, open: true, questions: [
        { id: 'q1', type: 'rating', q: 'ความพึงพอใจโดยรวมต่อรายวิชา', required: true },
        { id: 'q2', type: 'single', q: 'รูปแบบการเรียนที่ชอบมากที่สุด', options: ['บรรยาย', 'กิจกรรมกลุ่ม', 'กรณีศึกษา', 'เรียนออนไลน์'], required: true },
        { id: 'q3', type: 'long', q: 'ข้อเสนอแนะเพิ่มเติม', required: false },
      ], responses: [
        { at: '2026-12-01T10:00', answers: { q1: 5, q2: 'กิจกรรมกลุ่ม', q3: 'สนุกมากครับ' } },
        { at: '2026-12-01T10:05', answers: { q1: 4, q2: 'กรณีศึกษา', q3: '' } },
        { at: '2026-12-01T10:12', answers: { q1: 5, q2: 'กิจกรรมกลุ่ม', q3: 'อยากให้มีตัวอย่างเพิ่ม' } },
        { at: '2026-12-02T08:40', answers: { q1: 3, q2: 'บรรยาย', q3: '' } },
      ] },
      { id: 'f2', title: 'แบบทดสอบก่อนเรียน บทที่ 2', quiz: true, open: true, questions: [
        { id: 'q1', type: 'single', q: 'ข้อใดเป็นปัจจัยภายนอกในการวิเคราะห์ SWOT', options: ['จุดแข็ง', 'จุดอ่อน', 'โอกาส', 'วัฒนธรรมองค์กร'], answer: 'โอกาส', points: 1, required: true },
        { id: 'q2', type: 'single', q: 'PEST ย่อมาจากอะไร', options: ['Political Economic Social Technological', 'Price Event Sales Target', 'Product Earn Service Time'], answer: 'Political Economic Social Technological', points: 1, required: true },
        { id: 'q3', type: 'multi', q: 'ข้อใดเป็นหน้าที่ทางการจัดการ (เลือกได้หลายข้อ)', options: ['การวางแผน', 'การจัดองค์การ', 'การขายตรง', 'การควบคุม'], answer: ['การวางแผน', 'การจัดองค์การ', 'การควบคุม'], points: 2, required: true },
      ], responses: [] },
    ];

    const portfolio = [
      { id: 'p1', title: 'แผนธุรกิจร้านกาแฟสเปเชียลตี้', owner: s1[0].id, ownerName: s1[0].name, collab: [s1[1].name, s1[2].name], skills: ['แผนธุรกิจ', 'การเงินเบื้องต้น', 'การนำเสนอ'], desc: 'โครงงานกลุ่มรายวิชา BUS101 วิเคราะห์ตลาดและวางแผนการเงิน 3 ปี', course: 'BUS101', public: true, consent: 'ครบ' },
      { id: 'p2', title: 'แคมเปญโซเชียลมีเดียสำหรับแบรนด์ท้องถิ่น', owner: s2[3].id, ownerName: s2[3].name, collab: [], skills: ['Content Marketing', 'Canva', 'Analytics'], desc: 'ออกแบบแคมเปญ 4 สัปดาห์พร้อมวัดผล Engagement', course: 'MKT205', public: true, consent: 'ครบ' },
      { id: 'p3', title: 'กรณีศึกษากลยุทธ์ธุรกิจค้าปลีกไทย', owner: s3[5].id, ownerName: s3[5].name, collab: [s3[6].name], skills: ['การวิเคราะห์กลยุทธ์', 'การเขียนรายงาน'], desc: 'วิเคราะห์ Five Forces และกลยุทธ์การเติบโต', course: 'MGT340', public: false, consent: 'รอผู้ร่วมงาน 1 คน' },
      { id: 'p4', title: 'Dashboard ยอดขายด้วย Excel', owner: s1[8].id, ownerName: s1[8].name, collab: [], skills: ['Excel', 'Data Visualization'], desc: 'สรุปยอดขายรายเดือนแบบโต้ตอบได้', course: '', public: true, consent: 'ครบ' },
    ];

    return {
      version: 2,
      staff: [
        { id: '6950175', name: 'อ.ศศิธร วัฒนากุล', role: 'teacher', courses: ['c1', 'c2', 'c3'] },
        { id: 'A0001', name: 'ผู้ดูแลระบบ', role: 'admin', courses: ['c1', 'c2', 'c3'] },
      ],
      students, courses, enroll, groups, plan, assignments, subs, scores, notes, materials, announcements, rounds, activities, forms, portfolio,
      followups: {},
    };
  }

  // ฐานข้อมูลว่างสำหรับใช้งานจริง: เก็บเฉพาะบัญชีบุคลากรและการตั้งค่า
  const DEMO_STAFF = [
    { id: '6950175', name: 'อ.ศศิธร วัฒนากุล', role: 'teacher', courses: [] },
    { id: 'A0001', name: 'ผู้ดูแลระบบ', role: 'admin', courses: [] },
  ];
  function emptyDB(staff, prefs) {
    const d = {
      version: 2, staff: (staff || DEMO_STAFF).map(s => ({ ...s, courses: [] })),
      students: [], courses: [], enroll: {}, groups: {}, plan: {}, assignments: [], subs: {}, scores: {}, notes: {},
      materials: {}, announcements: {}, rounds: [], activities: [], forms: [], portfolio: [], followups: {},
      events: [], audit: [], qbank: {}, exams: [], liveTopics: [], pfGroups: [], studentPins: {},
      seedFiles: true, _liveSeeded: true, _examSeeded: true, migId6950175: true, realData: true,
    };
    if (prefs) d.prefs = prefs;
    return d;
  }
  window.emptyDB = emptyDB;
  window.sampleDB = seed;
  // มีข้อมูลตัวอย่างค้างอยู่หรือไม่ (รายวิชาสาธิต BUS101 / MKT205 / MGT340)
  window.hasSampleData = function () {
    const d = window.DB; if (!d || d.realData) return false;
    return (d.courses || []).some(c => ({ c1: 'BUS101', c2: 'MKT205', c3: 'MGT340' })[c.id] === c.code);
  };

  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
  if (!db || db.version !== 2) db = emptyDB();

  // ย้ายข้อมูลเดิมให้มีฟิลด์ใหม่ โดยไม่ล้างข้อมูลที่ผู้ใช้แก้ไว้
  const SLOTS = { c1: [{ day: 1, start: '09:00', end: '12:00', room: 'อาคาร 11 ห้อง 1104' }], c2: [{ day: 2, start: '13:00', end: '16:00', room: 'อาคาร 9 ห้อง 905' }], c3: [{ day: 4, start: '09:00', end: '12:00', room: 'ออนไลน์ (MS Teams)' }] };
  db.courses.forEach(c => { if (!c.slots) c.slots = SLOTS[c.id] || []; });
  db.courses.forEach(c => { if (c.building == null) { const m = ((c.slots || [])[0] || {}).room?.match(/อาคาร\s*(\S+)\s*ห้อง\s*(\S+)/); c.building = m ? m[1] : ''; c.room = m ? m[2] : ''; } });
  db.events = db.events || [{ id: 'ev1', title: 'ประชุมคณะกรรมการหลักสูตร', date: '2026-12-09', start: '13:30', end: '15:00', place: 'ห้องประชุมคณะ', note: '' }, { id: 'ev2', title: 'ส่งเกรดกลางภาค', date: '2027-01-15', start: '09:00', end: '10:00', place: '', note: 'ส่งผ่านระบบทะเบียน' }];
  db.audit = db.audit || [];
  db.qbank = db.qbank || { c1: [
    { id: 'qb1', type: 'single', q: 'ข้อใดเป็นปัจจัยภายนอกในการวิเคราะห์ SWOT', options: ['จุดแข็ง', 'จุดอ่อน', 'โอกาส', 'วัฒนธรรมองค์กร'], answer: 'โอกาส', points: 1, topic: 'บทที่ 2' },
    { id: 'qb2', type: 'single', q: 'หน้าที่ใดกำหนดเป้าหมายและแนวทางการดำเนินงาน', options: ['การวางแผน', 'การจัดองค์การ', 'การชี้นำ', 'การควบคุม'], answer: 'การวางแผน', points: 1, topic: 'บทที่ 3' },
    { id: 'qb3', type: 'multi', q: 'ข้อใดเป็นปัจจัยในการวิเคราะห์ PEST (เลือกได้หลายข้อ)', options: ['การเมือง', 'เศรษฐกิจ', 'คู่แข่ง', 'เทคโนโลยี'], answer: ['การเมือง', 'เศรษฐกิจ', 'เทคโนโลยี'], points: 2, topic: 'บทที่ 2' },
    { id: 'qb4', type: 'tf', q: 'โครงสร้างองค์การแบบแบนราบมีจำนวนระดับการบังคับบัญชามาก', options: ['ถูก', 'ผิด'], answer: 'ผิด', points: 1, topic: 'บทที่ 4' },
    { id: 'qb5', type: 'short', q: 'ทฤษฎีลำดับขั้นความต้องการเป็นของนักวิชาการท่านใด (ตอบนามสกุลภาษาอังกฤษ)', answer: 'Maslow', points: 1, topic: 'บทที่ 5' },
    { id: 'qb6', type: 'single', q: 'การควบคุมที่เกิดขึ้นระหว่างการดำเนินงานเรียกว่าอะไร', options: ['Feedforward', 'Concurrent', 'Feedback', 'Budget'], answer: 'Concurrent', points: 1, topic: 'บทที่ 9' },
  ] };
  if (!db.seedFiles) { db.seedFiles = true; const a1 = db.assignments.find(a => a.id === 'c1-a1'); if (a1 && !a1.files) a1.files = [{ name: 'ใบงานที่ 1 (Word)', url: '#', size: 245760 }, { name: 'ตัวอย่างการวิเคราะห์ PEST', url: 'https://www.spu.ac.th' }]; db.materials.c1?.forEach((m, i) => { if (m.week == null) m.week = i < 2 ? 1 : i + 1; }); }
  db.exams = db.exams || [{ id: 'ex1', courseId: 'c1', title: 'แบบทดสอบย่อยบทที่ 1–3 (ออนไลน์)', assignId: 'c1-a2', qids: ['qb1', 'qb2', 'qb3', 'qb4'], minutes: 20, shuffle: true, open: '', close: '', status: 'draft', attempts: [] }];
  db.announcements && Object.values(db.announcements).forEach(list => list.forEach(n => { if (n.scheduleAt === undefined) n.scheduleAt = ''; }));
  // เปลี่ยนรหัสพนักงานอาจารย์ต้นแบบ T1001 → 6950175 (ข้อมูลเดิมในเครื่องยังอยู่ครบ PIN เดิมใช้ได้)
  if (!db.migId6950175) { db.migId6950175 = true; const t = db.staff && db.staff.find(x => x.id === 'T1001');
    if (t && !db.staff.some(x => x.id === '6950175')) { if (t.pinHash) t.pinId = t.pinId || 'T1001'; t.id = '6950175';
      (db.portfolio || []).forEach(p => { if (p.owner === 'T1001') p.owner = '6950175'; });
      try { const ss = JSON.parse(sessionStorage.getItem('spu-sc-session')); if (ss && ss.id === 'T1001') sessionStorage.setItem('spu-sc-session', JSON.stringify(t)); } catch (e) {} } }
  window.DB = db;
  let warned = 0;
  window.saveDB = function () {
    try { localStorage.setItem(KEY, JSON.stringify(window.DB)); return true; } catch (e) {
      console.warn(e);
      if (Date.now() - warned > 8000 && window.SC && window.SC.toast) { warned = Date.now(); window.SC.toast('บันทึกข้อมูลไม่สำเร็จ พื้นที่เก็บข้อมูลของเบราว์เซอร์อาจเต็ม กรุณาสำรองข้อมูลที่หน้าตั้งค่า แล้วลบไฟล์แนบหรือข้อมูลที่ไม่ใช้', 'err'); }
      return false;
    }
  };
  window.resetDB = function () { localStorage.removeItem(KEY); location.reload(); };
  // ล้างข้อมูลตัวอย่าง/ข้อมูลรายวิชาทั้งหมด แต่เก็บบัญชีบุคลากร PIN และการตั้งค่าไว้
  window.clearAllData = function () {
    const cur = window.DB || {};
    window.DB = emptyDB(cur.staff && cur.staff.length ? cur.staff : null, cur.prefs);
    try { localStorage.removeItem('spu-sc-outbox'); } catch (e) {}
    return window.saveDB();
  };
  window.saveDB();
})();

/* เปิดหลายแท็บ: ถ้าอีกแท็บบันทึกข้อมูล ให้แท็บนี้โหลดข้อมูลล่าสุดแทนการเขียนทับ */
window.addEventListener('storage', (e) => {
  if (e.key !== 'spu-smartclass-v1' || !e.newValue || document.documentElement.classList.contains('cloud-student')) return;
  try { window.DB = JSON.parse(e.newValue); } catch (err) { return; }
  if (document.body.dataset.dirty) { window.SC?.toast?.('ข้อมูลถูกแก้จากอีกแท็บ คะแนนที่ยังไม่บันทึกในแท็บนี้อาจทับข้อมูลนั้น', 'err'); return; }
  if (/^#\/(show\/|tools\/(wordcloud|poll|board|livewall))/.test(location.hash)) return; // หน้ากิจกรรมสดรีเฟรชผลเอง
  if (sessionStorage.getItem('spu-sc-session') && !document.querySelector('.modal-bg')) window.SC?.render?.();
});
