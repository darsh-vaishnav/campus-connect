/* ==========================================================================
   Campus Connect - Clean Vanilla JavaScript (ES6+)
   Pure HTML5 + CSS3 + JavaScript (no frameworks, no external libraries).
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. SIMPLE HELPER FUNCTIONS
   -------------------------------------------------------------------------- */

function getElement(selector) {
  return document.querySelector(selector);
}

function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  return String(text).replace(/[&<>"]/g, function (char) {
    return map[char];
  });
}

function getInputValue(id) {
  const element = document.getElementById(id);
  return element ? element.value : '';
}

function showInlineError(message) {
  const errorBox = document.getElementById('auth-error');
  if (errorBox) {
    errorBox.textContent = message;
  }
}

function createField(id, labelText, type = 'text', placeholder = '') {
  return `
    <label for="${id}">${labelText}</label>
    <input id="${id}" type="${type}" placeholder="${placeholder}">
  `;
}

function createTableCard(heading, headers, rows) {
  return `
    <div class="card table-wrap">
      <h2>${heading}</h2>
      <table>
        <thead>
          <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
        </thead>
        <tbody>${rows.join('')}</tbody>
      </table>
    </div>
  `;
}

function createTableRow(cells) {
  return `<tr>${cells.map(cell => `<td>${cell}</td>`).join('')}</tr>`;
}

function createStatCard(label, value, note = '') {
  return `
    <div class="card">
      <div class="muted">${label}</div>
      <div class="big-number">${value}</div>
      <div class="muted">${note}</div>
    </div>
  `;
}

const STATUS_ICONS = {
  ok: '✓',
  error: '✕',
  warn: '!',
  info: 'i'
};

function createBadge(status, customLabel) {
  const typeMap = {
    Approved: 'ok',
    Present: 'ok',
    Paid: 'ok',
    Registered: 'ok',
    Pending: 'warn',
    'In review': 'warn',
    Rejected: 'error',
    Failed: 'error',
    Open: 'info',
    Submitted: 'info'
  };
  const iconMap = {
    ok: '✓',
    warn: '…',
    error: '✕',
    info: '•'
  };
  const type = typeMap[status] || 'info';
  const label = customLabel || status;
  return `<span class="badge ${type}">${iconMap[type]} ${label}</span>`;
}

function createProgressBar(percent) {
  let colorClass = '';
  if (percent < 65) {
    colorClass = 'error';
  } else if (percent < 75) {
    colorClass = 'warn';
  }
  return `
    <div class="progress-bar" role="img" aria-label="${percent}%">
      <i class="${colorClass}" style="width: ${percent}%"></i>
    </div>
  `;
}

function createTabs(tabKey, options) {
  const current = appState.activeTabs[tabKey] || options[0];
  const buttons = options.map(option => `
    <button aria-pressed="${option === current}" data-tab="${tabKey}|${option}">
      ${option}
    </button>
  `).join('');
  return `<div class="tabs" role="group">${buttons}</div>`;
}

/* --------------------------------------------------------------------------
   2. POPUP MODALS & TOAST NOTIFICATIONS
   -------------------------------------------------------------------------- */

function showToast(message) {
  const toastEl = document.createElement('div');
  toastEl.className = 'toast';
  toastEl.textContent = message;
  getElement('#toast-container').append(toastEl);
  setTimeout(function () {
    toastEl.remove();
  }, 3200);
}

function showModal(options) {
  const overlay = document.createElement('div');
  const modalType = options.type || 'info';
  const primaryBtnClass = (modalType === 'error' && options.danger) ? 'danger' : 'primary';
  const wideClass = options.wide ? ' wide' : '';

  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-box${wideClass}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      ${options.hideIcon ? '' : `<div class="modal-icon ${modalType}" aria-hidden="true">${STATUS_ICONS[modalType]}</div>`}
      ${options.closeIcon ? '<button class="modal-close" type="button" aria-label="Close dialog">×</button>' : ''}
      <h2 id="modal-title">${escapeHtml(options.title)}</h2>
      <p class="muted" style="font-size: 15px">${escapeHtml(options.text || '')}</p>
      ${options.body || ''}
      <div class="row" style="margin-top: 16px; justify-content: flex-end">
        ${options.extraBtn ? `<button class="btn" data-extra>${escapeHtml(options.extraBtn)}</button>` : ''}
        ${options.secondary ? `<button class="btn" data-secondary>${escapeHtml(options.secondary)}</button>` : ''}
        ${options.primary ? `<button class="btn ${primaryBtnClass}" data-primary>${escapeHtml(options.primary)}</button>` : ''}
      </div>
    </div>
  `;

  function closeModal() {
    overlay.remove();
    document.removeEventListener('keydown', handleEscapeKey);
  }

  const closeButton = overlay.querySelector('.modal-close');
  if (closeButton) closeButton.onclick = closeModal;

  function handleEscapeKey(event) {
    if (event.key === 'Escape') {
      closeModal();
    }
  }

  document.addEventListener('keydown', handleEscapeKey);

  overlay.onclick = function (event) {
    if (event.target === overlay) {
      closeModal();
    }
  };

  const extraBtn = overlay.querySelector('[data-extra]');
  if (extraBtn) {
    extraBtn.onclick = function () {
      if (options.onExtra) options.onExtra(overlay);
    };
  }

  const secondaryBtn = overlay.querySelector('[data-secondary]');
  if (secondaryBtn) {
    secondaryBtn.onclick = function () {
      closeModal();
      if (options.onSecondary) options.onSecondary();
    };
  }

  const primaryBtn = overlay.querySelector('[data-primary]');
  if (primaryBtn) {
    primaryBtn.onclick = function () {
      if (options.onPrimary && options.onPrimary(overlay) === false) {
        return;
      }
      closeModal();
    };
  }

  document.body.append(overlay);
  const focusTarget = overlay.querySelector('input, [data-primary], button') || overlay;
  focusTarget.focus();

  return { close: closeModal, overlay };
}

/* --------------------------------------------------------------------------
   3. APPLICATION STATE & THEME MANAGEMENT
   -------------------------------------------------------------------------- */

const SESSION_STORAGE_KEY = 'campus-connect-session';

function readSavedSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY));
    return session && ['s', 'f', 'a'].includes(session.role) ? session : null;
  } catch (error) {
    return null;
  }
}

function saveSession(role) {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ role: role }));
  } catch (error) {
    // Private browsing or disabled storage: continue with the current visit.
  }
}

function clearSavedSession() {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (error) {
    // No saved state is safe to ignore.
  }
}

const savedSession = readSavedSession();

const appState = {
  role: savedSession ? savedSession.role : 's', // Active view role ('s', 'f', 'a')
  loggedInRole: savedSession ? savedSession.role : 's', // Role chosen at login time
  page: 'dash',               // Active page key
  authScreen: savedSession ? null : 'login', // 'login', 'forgot', 'otp', 'reset', or null
  activeTabs: {},             // Active tabs per page
  attYear: 2026,              // Attendance calendar year
  attMonth: 10,               // Attendance calendar month (0 = Jan, 10 = Nov)
  attSelectedDate: '2026-11-18', // Selected date in attendance calendar
  leaveScope: 'month',        // 'month' | 'semester' | 'overall'
  leaveMonth: '2026-11',      // Selected month filter
  annFilter: 'All',           // Announcement group filter
  profileMenuOpen: false,     // Corner profile menu state
  mobShortcutsOpen: false,    // Mobile dashboard expanded shortcut grid
  mobSlide: 0,                // Mobile campus photo carousel slide
  mobileIntroSeen: false,     // Mobile welcome animation has played
  notificationsRead: false,   // Notification centre state for this session
  studentPage: 1,
  studentSearch: '',
  studentSort: 'name'
};

// Always follow the device's system light/dark appearance
document.documentElement.removeAttribute('data-theme');
try {
  localStorage.removeItem('campus_portal_theme');
} catch (error) {
  // Ignore storage errors
}

/* --------------------------------------------------------------------------
   4. SAMPLE DATA
   -------------------------------------------------------------------------- */

const userProfiles = {
  s: {
    initials: 'AS',
    name: 'Aarav Shah',
    id: 'S2403',
    roleLabel: 'Student',
    subtitle: 'Semester 5 · Computer Science',
    email: 'aarav.shah@campus.edu',
    phone: '+91 98201 44120',
    guardian: 'Priya Shah (+91 98201 44100)'
  },
  f: {
    initials: 'DR',
    name: 'Dr. Rao',
    id: 'F108',
    roleLabel: 'Faculty',
    subtitle: 'Associate Professor · CSE',
    email: 'dr.rao@campus.edu',
    phone: '+91 98204 77810',
    guardian: 'Department Office · Ext. 204'
  },
  a: {
    initials: 'AD',
    name: 'Campus Admin',
    id: 'A001',
    roleLabel: 'Admin',
    subtitle: 'Central Administration Office',
    email: 'admin@campus.edu',
    phone: '+91 98200 10001',
    guardian: 'Registrar Desk · Ext. 101'
  }
};

const subjects = [
  ['Data Structures', 88],
  ['Operating Systems', 72],
  ['Database Systems', 66],
  ['Discrete Maths', 58],
  ['Technical English', 94]
];

const semesterResults = [
  { semester: 'Semester 1', year: '2022–23', date: '2022-12-20', sgpa: '8.1', cgpa: '8.1', credits: 22 },
  { semester: 'Semester 2', year: '2022–23', date: '2023-05-25', sgpa: '7.9', cgpa: '8.0', credits: 22 },
  { semester: 'Semester 3', year: '2023–24', date: '2023-12-18', sgpa: '8.2', cgpa: '8.1', credits: 23 },
  { semester: 'Semester 4', year: '2024–25', date: '2025-05-23', sgpa: '8.0', cgpa: '8.1', credits: 22 },
  { semester: 'Semester 5', year: '2025–26', date: '2026-05-27', sgpa: '8.4', cgpa: '8.2', credits: 22 }
];

const weeklyTestResults = [
  { date: '2022-09-12', semester: 'Semester 1', subject: 'Programming Fundamentals', test: 'Weekly Test 1', score: '18 / 20' },
  { date: '2022-11-07', semester: 'Semester 1', subject: 'Engineering Mathematics', test: 'Weekly Test 5', score: '16 / 20' },
  { date: '2023-02-13', semester: 'Semester 2', subject: 'Object-Oriented Programming', test: 'Weekly Test 2', score: '17 / 20' },
  { date: '2023-04-24', semester: 'Semester 2', subject: 'Digital Logic', test: 'Weekly Test 6', score: '15 / 20' },
  { date: '2023-09-18', semester: 'Semester 3', subject: 'Data Structures', test: 'Weekly Test 3', score: '19 / 20' },
  { date: '2024-10-14', semester: 'Semester 4', subject: 'Operating Systems', test: 'Weekly Test 2', score: '16 / 20' },
  { date: '2025-02-17', semester: 'Semester 4', subject: 'Database Systems', test: 'Weekly Test 4', score: '18 / 20' },
  { date: '2025-10-06', semester: 'Semester 5', subject: 'Software Engineering', test: 'Weekly Test 3', score: '18 / 20' },
  { date: '2026-03-16', semester: 'Semester 5', subject: 'Capstone Project', test: 'Weekly Test 1', score: '19 / 20' }
];

const weeklyTimetable = {
  Mon: [['09:00', 'Data Structures', 'Room B-204'], ['11:00', 'Database Systems', 'Lab 3']],
  Tue: [['10:00', 'Operating Systems', 'Room A-101']],
  Wed: [['09:00', 'Discrete Maths', 'Room B-204'], ['14:00', 'Technical English', 'Room C-12']],
  Thu: [['11:00', 'Operating Systems', 'Room A-101']],
  Fri: [['10:00', 'Database Systems', 'Lab 3'], ['13:00', 'Data Structures', 'Room B-204']]
};

// Specific dates where attendance was missed (shown with red X icon on calendar)
const missedAttendanceDates = {
  '2026-10-03': { subjects: ['Operating Systems'], reason: 'Sports / College Event' },
  '2026-10-14': { subjects: ['Discrete Maths', 'Technical English'], reason: 'Absent (Unexcused)' },
  '2026-10-22': { subjects: ['Operating Systems'], reason: 'Missed morning lecture' },
  '2026-11-04': { subjects: ['Discrete Maths', 'Technical English'], reason: 'Absent (Medical)' },
  '2026-11-12': { subjects: ['Operating Systems'], reason: 'Medical Leave (L-104)' },
  '2026-11-13': { subjects: ['Database Systems', 'Data Structures'], reason: 'Medical Leave (L-104)' },
  '2026-11-18': { subjects: ['Discrete Maths', 'Technical English'], reason: 'Missed classes' },
  '2026-11-24': { subjects: ['Operating Systems'], reason: 'Late entry marked absent' }
};

// Fee breakdown & virtually signed transactions
const feeItems = [
  ['Tuition', 42000],
  ['Library & Lab', 6000],
  ['Examination', 3500],
  ['Activity', 1500]
];

const feeTransactions = [
  {
    receiptId: 'R-2102',
    term: 'Term 1 · 2026–27',
    date: '18 Aug 2026',
    method: 'UPI',
    amount: 53000,
    status: 'Paid',
    items: feeItems.map(item => [...item]),
    signers: [
      {
        name: 'Dr. Meera Kulkarni',
        title: 'Chief Finance Officer',
        sigId: 'SIG-FIN-8841',
        time: '18 Aug 2026, 11:04 IST'
      },
      {
        name: 'Prof. R. K. Verma',
        title: 'University Registrar',
        sigId: 'SIG-REG-2094',
        time: '18 Aug 2026, 11:05 IST'
      }
    ]
  }
];

// Leave history across months and semesters so filters work across all 3 scopes
const studentLeaves = [
  {
    id: 'L-104',
    reason: 'Medical / Health',
    dates: '12 Nov – 13 Nov 2026',
    dateIso: '2026-11-12',
    monthKey: '2026-11',
    semester: 'Sem 5',
    days: 2,
    status: 'Approved',
    comment: 'Get well soon. Please submit notes from missed lectures.'
  },
  {
    id: 'L-108',
    reason: 'Personal',
    dates: '20 Nov 2026',
    dateIso: '2026-11-20',
    monthKey: '2026-11',
    semester: 'Sem 5',
    days: 1,
    status: 'Approved',
    comment: 'Approved by class advisor.'
  },
  {
    id: 'L-109',
    reason: 'Family',
    dates: '02 Dec 2026',
    dateIso: '2026-12-02',
    monthKey: '2026-12',
    semester: 'Sem 5',
    days: 1,
    status: 'Pending',
    comment: '—'
  },
  {
    id: 'L-087',
    reason: 'Sports / College Events',
    dates: '03 Oct 2026',
    dateIso: '2026-10-03',
    monthKey: '2026-10',
    semester: 'Sem 5',
    days: 0.5,
    status: 'Rejected',
    comment: 'Overlaps with an internal exam. Resubmit with a new date.'
  },
  {
    id: 'L-079',
    reason: 'Academic',
    dates: '14 Sep 2026',
    dateIso: '2026-09-14',
    monthKey: '2026-09',
    semester: 'Sem 5',
    days: 1,
    status: 'Approved',
    comment: 'Approved for inter-college symposium.'
  },
  {
    id: 'L-054',
    reason: 'Medical / Health',
    dates: '18 Mar – 19 Mar 2026',
    dateIso: '2026-03-18',
    monthKey: '2026-03',
    semester: 'Sem 4',
    days: 2,
    status: 'Approved',
    comment: 'Previous semester medical leave.'
  },
  {
    id: 'L-021',
    reason: 'Family',
    dates: '09 Sep – 10 Sep 2025',
    dateIso: '2025-09-09',
    monthKey: '2025-09',
    semester: 'Sem 2',
    days: 1.5,
    status: 'Approved',
    comment: 'First year approved leave.'
  }
];

const campusEvents = [
  ['Hackathon 2026', 'Tech', '12 Dec · Auditorium', 1],
  ['Inter-college Cricket', 'Sports', '15 Dec · Main Ground', 0],
  ['Career Talk: Product Design', 'Career', '18 Dec · Seminar Hall', 0]
];

// WhatsApp-group-like College Announcements Feed
const groupAnnouncements = [
  {
    id: 'A-1',
    dateGroup: '24 Nov 2026',
    sender: 'Campus Administration',
    senderRole: 'Admin',
    category: 'Administration',
    title: 'Extended Library Hours',
    message: 'Central Library will stay open until 11:00 PM during the upcoming exam preparation weeks. Carry your student ID card after 8:00 PM.',
    time: '09:30 AM',
    likes: 42,
    liked: false,
    noted: 31,
    isNoted: true,
    isSelf: false
  },
  {
    id: 'A-2',
    dateGroup: '25 Nov 2026',
    sender: 'Dr. Rao (CSE Dept)',
    senderRole: 'Faculty',
    category: 'Faculty',
    title: 'Database Systems Lab 3 Submission',
    message: 'Reminder: Upload your ER-diagram PDF before Friday 5:00 PM. Lab 3 systems will remain open for practice from 2:00 PM to 4:00 PM.',
    time: '02:15 PM',
    likes: 19,
    liked: false,
    noted: 26,
    isNoted: false,
    isSelf: false
  },
  {
    id: 'A-3',
    dateGroup: 'Today · 26 Nov 2026',
    sender: 'Academic Office',
    senderRole: 'Admin',
    category: 'Urgent',
    title: 'Timetable Update: Operating Systems',
    message: 'Tuesday Operating Systems (10:00 AM) has been shifted from Room A-101 to Room A-102 starting next week.',
    time: '10:05 AM',
    likes: 15,
    liked: false,
    noted: 28,
    isNoted: false,
    isSelf: false
  },
  {
    id: 'A-4',
    dateGroup: 'Today · 26 Nov 2026',
    sender: 'Cultural & Tech Council',
    senderRole: 'Admin',
    category: 'Events',
    title: 'Hackathon 2026 Team Check-in',
    message: 'Registered teams for Hackathon 2026 (12 Dec · Auditorium) can confirm team size (2–4 members) at the Student Hub desk.',
    time: '01:40 PM',
    likes: 34,
    liked: true,
    noted: 14,
    isNoted: false,
    isSelf: false
  }
];

const studentNames = [
  'Aarav Shah', 'Diya Patel', 'Ishaan Mehta', 'Kavya Joshi',
  'Rohan Desai', 'Meera Nair', 'Vihaan Rao', 'Anaya Gupta',
  'Kabir Singh', 'Sara Khan', 'Neel Trivedi', 'Tara Iyer'
];

let students = studentNames.map(function (name, index) {
  return {
    id: 'S' + (2400 + index),
    name: name,
    dept: ['CSE', 'ECE', 'MBA', 'BBA'][index % 4],
    att: 55 + (index * 7) % 43,
    status: index % 5 === 4 ? 'Inactive' : 'Active'
  };
});

let classRoster = students.slice(0, 8).map(function (student) {
  return { ...student, present: true };
});

let facultyLeaveRequests = [
  { id: 'L-109', who: 'Diya Patel', reason: 'Family', dates: '02 Dec', status: 'Pending' },
  { id: 'L-112', who: 'Rohan Desai', reason: 'Medical / Health', dates: '05–06 Dec', status: 'Pending' },
  { id: 'L-113', who: 'Sara Khan', reason: 'Academic', dates: '07 Dec', status: 'Pending' }
];

const auditLogs = [
  ['10:42', 'Dr. Rao', 'Approved leave L-104'],
  ['10:15', 'Admin', 'Edited student S2403'],
  ['09:50', 'Admin', 'Published timetable v3'],
  ['09:12', 'Admin', 'Changed attendance policy to 75%']
];

const studentProjects = [
  ['Smart Attendance System', 'Team of 3 · Mentor: Dr. Rao', 'Camera-based attendance prototype. Status: in progress.'],
  ['Campus Navigator', 'Solo · Mentor: Prof. Iyer', 'Indoor wayfinding web app. Status: submitted.']
];

let facultyAssignments = [
  { title: 'OS Lab 2', subject: 'Operating Systems', due: '2026-12-02', submissions: 14, graded: 0 },
  { title: 'DBMS Quiz 3', subject: 'Database Systems', due: '2026-12-05', submissions: 40, graded: 40 }
];

let notifications = [
  'Library hours extended for exams.',
  'Operating Systems moved to Room A-102.',
  'Leave L-104 was approved.'
];

let feeReconciliation = [
  ['Batch 24 Nov · UPI', '₹12.4 lakh', false],
  ['Batch 23 Nov · Card', '₹8.1 lakh', false],
  ['Batch 22 Nov · Net banking', '₹6.2 lakh', true]
];

let adminEvents = [
  { name: 'Hackathon 2026', date: '12 Dec', venue: 'Auditorium', published: true },
  { name: 'Career Talk', date: '18 Dec', venue: 'Seminar Hall', published: false }
];

let timetableEntries = [
  ['Mon', '09:00', 'Data Structures', 'B-204'],
  ['Mon', '11:00', 'Database Systems', 'Lab 3']
];

let studentDocuments = ['10th Marksheet', '12th Marksheet', 'Leaving Certificate'];

const alertLibrary = [
  ['Login successful', 'ok', 'Welcome back, Aarav.', 'Go to dashboard'],
  ['Invalid credentials', 'error', 'Check your ID and password, then try again.', 'Try again'],
  ['Incorrect OTP', 'error', 'The code doesn’t match. You have 2 attempts left.', 'Re-enter code', 'Resend'],
  ['Password reset link sent', 'ok', 'Check your inbox for the reset link.', 'Open email'],
  ['Confirm logout', 'warn', 'You’ll need to sign in again.', 'Log out', 'Stay signed in'],
  ['Unsaved changes', 'warn', 'Leave now and your edits will be lost.', 'Discard', 'Keep editing'],
  ['Attendance correction submitted', 'ok', 'Your faculty will review it within 2 working days.', 'View status'],
  ['Attendance correction rejected', 'error', 'Reviewer note: no session record for that date.', 'View details'],
  ['Low attendance warning', 'warn', 'Discrete Maths is at 58%, below the 75% policy.', 'View subject'],
  ['Confirm fee payment', 'info', 'Pay ₹53,000 using UPI?', 'Pay now', 'Cancel'],
  ['Payment successful', 'ok', 'Your payment was received.', 'View signed slip'],
  ['Payment pending', 'warn', 'Your bank is confirming. This can take up to 30 minutes.', 'Track payment'],
  ['Payment failed', 'error', 'No money was deducted. Try another method.', 'Retry payment', 'Change method'],
  ['Receipt ready to download', 'ok', 'Receipt R-2231 is ready.', 'Download slip'],
  ['Leave application submitted', 'ok', 'Reference L-110. We’ll notify you of the decision.', 'Track application'],
  ['Leave approved', 'ok', 'Your leave for 12–13 Nov is approved. Attendance is not changed automatically.', 'View details'],
  ['Leave rejected', 'error', 'See reviewer comments and resubmit if needed.', 'View comments'],
  ['Cancel leave application', 'warn', 'This withdraws L-109 from review.', 'Cancel application', 'Keep it'],
  ['Insufficient leave balance', 'error', 'You requested 4 days but have 2 left.', 'Edit dates'],
  ['Medical document required', 'warn', 'Attach a health application or doctor’s note.', 'Upload document'],
  ['Unsupported file format', 'error', 'Use JPG, PNG or PDF.', 'Choose another file'],
  ['File size exceeded', 'error', 'Files must be 2 MB or smaller.', 'Choose another file'],
  ['Document uploaded', 'ok', 'medical-note.pdf is attached.', 'Continue'],
  ['Announcement posted', 'ok', 'Your update is live in the campus group.', 'View group'],
  ['Event registration successful', 'ok', 'You’re registered for Hackathon 2026.', 'View registration'],
  ['Event registration closed', 'error', 'Registration ended on 08 Dec.', 'Browse events'],
  ['Cancel event registration', 'warn', 'Your seat will be released.', 'Cancel registration', 'Keep seat'],
  ['Timetable updated', 'info', 'Operating Systems moved to Room A-102 on Tue.', 'View change'],
  ['New campus notification', 'info', 'Library hours extended for exams.', 'Read now'],
  ['Offline connection', 'warn', 'Reconnect to continue. Saved drafts stay on this device.', 'Retry'],
  ['Server unavailable', 'error', 'We couldn’t reach the server. Try again shortly.', 'Retry'],
  ['Session expired', 'warn', 'Sign in again to continue.', 'Sign in'],
  ['Permission denied', 'error', 'Your role can’t open this page. Contact an admin for access.', 'Go back'],
  ['No search results', 'info', 'Nothing matches “xyz”. Try different words.', 'Clear search'],
  ['No records found', 'info', 'There are no records to show yet.', 'Add record'],
  ['Delete document?', 'error', 'This permanently removes the file.', 'Delete', 'Cancel'],
  ['Support request submitted', 'ok', 'Ticket H-310 created. Expect a reply within a day.', 'Track request'],
  ['Guardian approval required', 'warn', 'A guardian must approve this request first.', 'Send approval link'],
  ['More information requested', 'warn', 'Reviewer asks: please attach the discharge summary.', 'Reply'],
  ['Changes saved', 'ok', 'Your updates are live.', 'Done']
];

/* --------------------------------------------------------------------------
   5. NAVIGATION SIDEBAR, PINNED CORNER PROFILE MENU & ROUTING
   -------------------------------------------------------------------------- */

const NAV_MENUS = {
  s: [
    ['dash', 'Dashboard'],
    ['results', 'Results'],
    ['att', 'Attendance'],
    ['asg', 'Assignments'],
    ['fee', 'Fees'],
    ['leave', 'Leave'],
    ['tt', 'Timetable'],
    ['ann', 'Announcements'],
    ['ev', 'Events'],
    ['docs', 'Documents'],
    ['proj', 'Projects'],
    ['help', 'Helpdesk'],
    ['set', 'Settings'],
    ['pop', 'Alert library'],
    ['more', 'All modules']
  ],
  f: [
    ['dash', 'Dashboard'],
    ['mark', 'Mark attendance'],
    ['fleave', 'Leave requests'],
    ['ann', 'Announcements'],
    ['asg', 'Assignments'],
    ['sched', 'Schedule'],
    ['pop', 'Alert library'],
    ['set', 'Settings'],
    ['more', 'All modules']
  ],
  a: [
    ['dash', 'Dashboard'],
    ['stu', 'Students'],
    ['aleave', 'Leave review'],
    ['fees', 'Fees'],
    ['ann', 'Announcements'],
    ['evt', 'Events'],
    ['tte', 'Timetable'],
    ['rep', 'Reports'],
    ['asg', 'Assignments'],
    ['aud', 'Audit log'],
    ['pop', 'Alert library'],
    ['set', 'Settings'],
    ['more', 'All modules']
  ]
};

const NAV_ICONS = {
  dash: '⌂',
  results: '▤',
  att: '🕒',
  fee: '₹',
  leave: '✉',
  tt: '▦',
  ann: '💬',
  ev: '✦',
  docs: '📄',
  proj: '◈',
  help: '?',
  set: '⚙',
  pop: '!',
  more: '⋮',
  mark: '☑',
  fleave: '✉',
  asg: '✎',
  sched: '▦',
  stu: '👥',
  aleave: '✉',
  fees: '₹',
  evt: '✦',
  tte: '▦',
  rep: '📊',
  aud: '🛡'
};

function getNavIcon(key) {
  const paths = {
    dash: '<path d="m3 11 9-7 9 7v9H3z"/><path d="M9 21v-6h6v6"/>',
    results: '<path d="M5 3h14v18H5z"/><path d="M8 16v2M12 12v6M16 8v10"/>',
    att: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 15l2 2 5-5"/>',
    fee: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    fees: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    leave: '<path d="M4 5h16v14H4z"/><path d="m4 7 8 6 8-6"/>',
    fleave: '<path d="M4 5h16v14H4z"/><path d="m4 7 8 6 8-6"/>',
    aleave: '<path d="M4 5h16v14H4z"/><path d="m4 7 8 6 8-6"/>',
    tt: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8 13h8M8 17h5"/>',
    sched: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8 13h8M8 17h5"/>',
    tte: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8 13h8M8 17h5"/>',
    ann: '<path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 9 9 0 0 1-3.7-.8L4 20l1.4-3.4A7.1 7.1 0 0 1 4 12a7.5 7.5 0 0 1 8-7.5 7.5 7.5 0 0 1 8 7z"/>',
    docs: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    proj: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.1 1.9c-1.1.9-1.6 1.4-1.6 3.1M12 17h.01"/>',
    set: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
    stu: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 20v-1a5 5 0 0 0-3-4.6"/>',
    rep: '<path d="M4 20V4M4 20h17M8 16v-4M13 16V7M18 16v-7"/>',
    aud: '<path d="M12 3 4 6v5c0 5 3.4 8 8 10 4.6-2 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/>',
    mark: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="m8 13 2.5 2.5L16.5 9M7 4V2M17 4V2"/>',
    asg: '<path d="m14 5 5 5-9.5 9.5H4.5v-5zM12 7l5 5"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    ev: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/>',
    evt: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/>'
  };
  const fallback = '<circle cx="12" cy="12" r="3"/>';
  return `<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">${paths[key] || fallback}</svg>`;
}

function setMobileSidebarOpen(isOpen) {
  const sidebar = getElement('#sidebar');
  const backdrop = getElement('#sidebar-backdrop');
  if (sidebar) sidebar.classList.toggle('open', isOpen);
  if (backdrop) backdrop.classList.toggle('open', isOpen);
  document.body.classList.toggle('mobile-menu-open', isOpen);
}

function renderMobileBottomNav() {
  const navEl = getElement('#mobile-bottom-nav');
  if (!navEl) return;

  const shortcutsByRole = {
    s: [['dash', 'Home'], ['results', 'Results'], ['asg', 'Assignments'], ['ann', 'Updates']],
    f: [['dash', 'Home'], ['mark', 'Attendance'], ['asg', 'Assignments'], ['ann', 'Updates']],
    a: [['dash', 'Home'], ['stu', 'Students'], ['rep', 'Reports'], ['ann', 'Updates']]
  };
  const shortcuts = shortcutsByRole[appState.role] || shortcutsByRole.s;
  navEl.innerHTML = shortcuts.map(function ([key, label]) {
    const active = key === appState.page ? 'aria-current="page"' : '';
    return `<button class="mobile-bottom-nav-btn" data-page="${key}" ${active}>${getNavIcon(key)}<span>${label}</span></button>`;
  }).join('') + `<button class="mobile-bottom-nav-btn" data-mobile-menu aria-label="Open all modules">${getNavIcon('more')}<span>More</span></button>`;
}

function renderSidebar() {
  const sectionTitles = {
    s: 'STUDENT MENU',
    f: 'FACULTY MENU',
    a: 'ADMIN MENU'
  };

  const linksHtml = NAV_MENUS[appState.role].map(function ([pageKey, label]) {
    const isCurrent = pageKey === appState.page ? 'aria-current="page"' : '';
    return `<button class="nav-btn" data-page="${pageKey}" ${isCurrent}><span class="nav-icon" aria-hidden="true">${getNavIcon(pageKey)}</span><span>${label}</span></button>`;
  }).join('');

  getElement('#sidebar').innerHTML = `
    <div class="logo heading">Campus Connect</div>
    <div class="muted" style="padding: 0 8px 16px">One campus. One connected experience.</div>
    <div class="sidebar-section-label">${sectionTitles[appState.role]}</div>
    ${linksHtml}
  `;

  renderMobileBottomNav();

  document.querySelectorAll('[data-page]').forEach(function (button) {
    button.onclick = function () {
      navigateTo(button.dataset.page);
    };
  });
  document.querySelectorAll('[data-mobile-menu]').forEach(function (button) {
    button.onclick = function () {
      setMobileSidebarOpen(true);
    };
  });
}

function renderProfileCorner() {
  const profile = userProfiles[appState.role];
  const avatarEl = getElement('#profile-avatar');
  const nameEl = getElement('#profile-trigger-name');
  const roleEl = getElement('#profile-trigger-role');
  const menuEl = getElement('#profile-menu');
  const triggerEl = getElement('#profile-trigger');

  if (!avatarEl || !menuEl || !triggerEl) return;

  avatarEl.textContent = profile.initials;
  nameEl.textContent = profile.name;
  roleEl.textContent = profile.roleLabel;

  triggerEl.setAttribute('aria-expanded', String(appState.profileMenuOpen));
  menuEl.classList.toggle('open', appState.profileMenuOpen);

  menuEl.innerHTML = `
    <div class="profile-menu-header">
      <div style="font-weight: 800; font-size: 14px">${escapeHtml(profile.name)}</div>
      <div class="muted">${escapeHtml(profile.id)} · ${escapeHtml(profile.subtitle)}</div>
    </div>
    <button class="profile-menu-item" data-profile-act="openProfile">My Profile <span>→</span></button>
    <button class="profile-menu-item" data-profile-act="goDash">Dashboard <span>⌂</span></button>
    <button class="profile-menu-item" data-profile-act="goAnn">Announcements Group <span>💬</span></button>
    <button class="profile-menu-item" data-profile-act="goSet">Settings <span>⚙</span></button>
    <div class="profile-menu-divider"></div>
    <button class="profile-menu-item danger-text" data-profile-act="logout">Log out <span>⎋</span></button>
  `;

  menuEl.querySelectorAll('[data-profile-act]').forEach(function (btn) {
    btn.onclick = function () {
      const act = btn.dataset.profileAct;
      appState.profileMenuOpen = false;
      renderProfileCorner();

      if (act === 'openProfile') ACTIONS.openProfileModal();
      else if (act === 'goDash') navigateTo('dash');
      else if (act === 'goAnn') navigateTo('ann');
      else if (act === 'goSet') navigateTo('set');
      else if (act === 'logout') ACTIONS.logout();
    };
  });
}

function navigateTo(pageKey) {
  appState.page = pageKey;
  appState.studentPage = 1;
  appState.studentSearch = '';
  appState.profileMenuOpen = false;
  renderApp();
  setMobileSidebarOpen(false);
  window.scrollTo(0, 0);
}

function renderApp() {
  document.body.classList.toggle('auth-screen', Boolean(appState.authScreen));

  if (appState.authScreen) {
    appState.profileMenuOpen = false;
    const mobileNav = getElement('#mobile-bottom-nav');
    if (mobileNav) mobileNav.innerHTML = '';
    getElement('#page-content').innerHTML = AUTH_VIEWS[appState.authScreen]();
    bindPageEvents();
    return;
  }

  renderSidebar();
  renderProfileCorner();
  const workspaceControl = getElement('#workspace-control');
  if (workspaceControl) {
    workspaceControl.hidden = appState.loggedInRole !== 'f';
  }
  const roleSpecificKey = appState.role + ':' + appState.page;
  const viewRenderer = PAGE_VIEWS[roleSpecificKey] || PAGE_VIEWS[appState.page];
  getElement('#page-content').innerHTML = viewRenderer();
  bindPageEvents();
  getElement('#role-select').value = appState.role;
  showMobileIntro();
}

function showMobileIntro() {
  const intro = getElement('#mobile-app-intro');
  if (!intro || appState.mobileIntroSeen || !window.matchMedia('(max-width: 800px)').matches) return;
  appState.mobileIntroSeen = true;
  intro.classList.add('visible');
  window.setTimeout(function () {
    intro.classList.add('leaving');
    window.setTimeout(function () { intro.classList.remove('visible', 'leaving'); }, 380);
  }, 900);
}

function bindPageEvents() {
  document.querySelectorAll('[data-tab]').forEach(function (button) {
    button.onclick = function () {
      const parts = button.dataset.tab.split('|');
      appState.activeTabs[parts[0]] = parts[1];
      renderApp();
    };
  });

  document.querySelectorAll('[data-act]').forEach(function (button) {
    button.onclick = function () {
      ACTIONS[button.dataset.act](button.dataset.arg, button);
    };
  });
}

/* --------------------------------------------------------------------------
   6. ATTENDANCE CALENDAR & DAY ROUTINE BUILDER
   -------------------------------------------------------------------------- */

function formatDateIso(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function getDayRoutineInfo(dateIso) {
  const parts = dateIso.split('-').map(Number);
  const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const fullDayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const shortDay = dayNames[dateObj.getDay()];
  const classes = weeklyTimetable[shortDay] || [];
  const missedRecord = missedAttendanceDates[dateIso] || null;
  const prettyDate = `${fullDayNames[dateObj.getDay()]}, ${parts[2]} ${monthNames[parts[1] - 1]} ${parts[0]}`;

  return {
    prettyDate,
    shortDay,
    classes,
    missedRecord,
    isWeekend: dateObj.getDay() === 0 || dateObj.getDay() === 6,
    isFuture: dateIso > '2026-11-26'
  };
}

function buildDayRoutineHtml(dateIso) {
  const routine = getDayRoutineInfo(dateIso);
  let routineBodyHtml = '';

  if (routine.isWeekend) {
    routineBodyHtml = '<p class="muted" style="margin-top: 12px">Weekend — No regular classes scheduled.</p>';
  } else if (!routine.classes.length) {
    routineBodyHtml = '<p class="muted" style="margin-top: 12px">No classes scheduled on this day.</p>';
  } else {
    routineBodyHtml = routine.classes.map(function ([time, subject, room]) {
      const wasMissed = routine.missedRecord && routine.missedRecord.subjects.includes(subject);
      let statusBadge = createBadge('Open', 'Scheduled');
      if (!routine.isFuture) {
        statusBadge = wasMissed
          ? createBadge('Rejected', 'Missed')
          : createBadge('Present', 'Attended');
      }

      return `
        <div class="routine-item">
          <div class="row between">
            <div>
              <div class="muted">${time} · ${room}</div>
              <div style="font-weight: 700; margin-top: 2px">${subject}</div>
            </div>
            ${statusBadge}
          </div>
          ${wasMissed ? `<button class="btn small" style="margin-top: 8px" data-act="requestCorrection" data-arg="${subject}">Request correction</button>` : ''}
        </div>
      `;
    }).join('');
  }

  return `
    ${routine.missedRecord ? `<p class="error" style="font-size: 13px; font-weight: 700; margin: 8px 0 0">Missed class(es): ${escapeHtml(routine.missedRecord.reason)}</p>` : ''}
    ${routineBodyHtml}
  `;
}

function buildAttendanceCalendarHtml() {
  const year = appState.attYear;
  const month = appState.attMonth;
  const monthTitles = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun
  const totalDays = new Date(year, month + 1, 0).getDate();

  let cellsHtml = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    .map(w => `<div class="calendar-weekday">${w}</div>`).join('');

  for (let blank = 0; blank < firstDayOfWeek; blank++) {
    cellsHtml += '<div class="calendar-day empty"></div>';
  }

  for (let day = 1; day <= totalDays; day++) {
    const dateIso = formatDateIso(year, month, day);
    const weekday = new Date(year, month, day).getDay();
    const isWeekend = weekday === 0 || weekday === 6;
    const isMissed = Boolean(missedAttendanceDates[dateIso]);
    const isPastOrToday = dateIso <= '2026-11-26';
    const isSelected = dateIso === appState.attSelectedDate;

    let dayClass = 'calendar-day';
    if (isMissed) {
      dayClass += ' missed';
    } else if (!isWeekend && isPastOrToday) {
      dayClass += ' present';
    }

    if (isSelected) {
      dayClass += ' selected';
    }

    cellsHtml += `
      <button class="${dayClass}" data-act="selectAttendanceDay" data-arg="${dateIso}" aria-label="${dateIso}">
        <span>${day}</span>
      </button>
    `;
  }

  return `
    <div class="att-layout">
      <div class="card">
        <div class="calendar-header">
          <h2>${monthTitles[month]} ${year}</h2>
          <div class="row">
            <button class="btn small" data-act="changeAttendanceMonth" data-arg="-1" aria-label="Previous month">‹ Prev</button>
            <button class="btn small" data-act="changeAttendanceMonth" data-arg="1" aria-label="Next month">Next ›</button>
          </div>
        </div>
        <div class="calendar-grid">${cellsHtml}</div>
        <div class="calendar-legend">
          <span><i class="calendar-legend-swatch missed"></i> Missed day</span>
          <span><i class="calendar-legend-swatch present"></i> Present</span>
          <span>· Weekend / Scheduled</span>
        </div>
      </div>
    </div>
  `;
}

/* --------------------------------------------------------------------------
   7. AUTHENTICATION SCREENS
   -------------------------------------------------------------------------- */

const AUTH_VIEWS = {
  login: function () {
    return `
      <div class="card" style="max-width: 420px; margin: 8vh auto">
        <div class="logo heading">Campus Connect</div>
        <p class="muted">One Campus. One Connected Experience.</p>
        <label for="user-role">I am a</label>
        <select id="user-role">
          <option value="s">Student</option>
          <option value="f">Faculty</option>
          <option value="a">Admin</option>
        </select>
        ${createField('user-id', 'ID', 'text', 'e.g. S2403')}
        ${createField('user-password', 'Password', 'password')}
        <div class="error-msg" id="auth-error"></div>
        <button class="btn primary" style="margin-top: 12px; width: 100%" data-act="signIn">Sign in</button>
        <button class="btn small" style="margin-top: 8px" data-act="switchAuth" data-arg="forgot">Forgot password?</button>
        <p class="muted">Prototype: any ID and password works, except the password “wrong”.</p>
      </div>
    `;
  },

  forgot: function () {
    return `
      <div class="card" style="max-width: 420px; margin: 8vh auto">
        <h2>Reset password</h2>
        ${createField('reset-email', 'Email', 'email')}
        <div class="error-msg" id="auth-error"></div>
        <div class="row" style="margin-top: 12px">
          <button class="btn primary" data-act="sendResetLink">Send reset link</button>
          <button class="btn" data-act="switchAuth" data-arg="login">Back</button>
        </div>
      </div>
    `;
  },

  otp: function () {
    return `
      <div class="card" style="max-width: 420px; margin: 8vh auto">
        <h2>Enter code</h2>
        <p class="muted">Any 4 digits except 0000.</p>
        ${createField('otp-code', '4-digit code', 'text', '0000')}
        <div class="error-msg" id="auth-error"></div>
        <button class="btn primary" data-act="verifyOtp">Verify</button>
      </div>
    `;
  },

  reset: function () {
    return `
      <div class="card" style="max-width: 420px; margin: 8vh auto">
        <h2>New password</h2>
        ${createField('new-password', 'New password', 'password')}
        ${createField('confirm-password', 'Confirm password', 'password')}
        <div class="error-msg" id="auth-error"></div>
        <button class="btn primary" data-act="saveNewPassword">Save password</button>
      </div>
    `;
  }
};

/* --------------------------------------------------------------------------
   8. PAGE VIEWS (Student, Faculty, Admin, and Shared Pages)
   -------------------------------------------------------------------------- */

const PAGE_VIEWS = {
  dash: function () {
    if (appState.role === 's') {
      const novLeaveDays = studentLeaves
        .filter(l => l.monthKey === '2026-11' && l.status === 'Approved')
        .reduce((sum, l) => sum + l.days, 0);

      const firstName = userProfiles.s.name.split(' ')[0];
      const upperName = firstName.toUpperCase();
      const overallAtt = 75;
      const ringRadius = 28;
      const ringCirc = 2 * Math.PI * ringRadius;
      const ringOffset = ringCirc * (1 - overallAtt / 100);
      const lowSubjectCount = subjects.filter(([, p]) => p < 75).length;

      const pcDashboardHtml = `
        <div class="pc-dashboard">
          <div class="dash-eyebrow">STUDENT WORKSPACE</div>
          <div class="dash-header-row">
            <div>
              <h1>Dashboard</h1>
              <div class="muted">Your campus at a glance.</div>
            </div>
            <div class="row">
              <button class="btn small" data-act="exportDashboardSummary">↓ Export</button>
              <button class="btn small primary" data-act="goTo" data-arg="ann">View updates</button>
            </div>
          </div>

          <div class="dash-hero-card">
            <div>
              <div class="dash-hero-tag">THURSDAY · CAMPUS UPDATE</div>
              <h2 class="dash-hero-title">Good morning, ${escapeHtml(firstName)}</h2>
              <p class="dash-hero-sub">Ready for another productive day? Here’s what’s happening on your campus.</p>
              <button class="dash-hero-btn" data-act="goTo" data-arg="ev">Explore campus events →</button>
            </div>
            <div class="dash-uni-frame">
              <img class="dash-uni-img" src="assets/swaminarayan-university-gate.jpeg" alt="Swaminarayan University main gate">
              <div class="dash-uni-caption">
                <span>Swaminarayan University</span>
                <span>Main Campus</span>
              </div>
            </div>
          </div>

          <div class="pc-kpi-grid">
            <button class="pc-kpi-card" data-act="goTo" data-arg="att" aria-label="Open attendance">
              <span class="pc-kpi-corner blue">◷</span>
              <span class="muted">Overall attendance</span>
              <span class="big-number" style="margin: 8px 0 4px">${overallAtt}%</span>
              <span class="muted">${lowSubjectCount} subjects need attention</span>
            </button>
            <button class="pc-kpi-card" data-act="goTo" data-arg="fee" aria-label="Open fees">
              <span class="pc-kpi-corner mint">₹</span>
              <span class="muted">Fees due</span>
              <span class="big-number" style="margin: 8px 0 4px">₹53,000</span>
              <span class="muted">Due 15 December</span>
            </button>
            <button class="pc-kpi-card" data-act="goTo" data-arg="tt" aria-label="Open timetable">
              <span class="pc-kpi-corner amber">▦</span>
              <span class="muted">Next class</span>
              <span class="big-number" style="margin: 8px 0 4px">09:00</span>
              <span class="muted">Data Structures · B-204</span>
            </button>
            <button class="pc-kpi-card" data-act="goTo" data-arg="leave" aria-label="Open leave applications">
              <span class="pc-kpi-corner pink">✉</span>
              <span class="muted">Leaves this month</span>
              <span class="big-number" style="margin: 8px 0 4px">${novLeaveDays} days</span>
              <span class="muted">1 application pending</span>
            </button>
          </div>

          <div class="grid">
            <div class="card">
              <h2>Quick actions</h2>
              <div class="row" style="margin-top: 12px">
                <button class="btn primary" data-act="goTo" data-arg="leave">Apply for leave</button>
                <button class="btn" data-act="goTo" data-arg="fee">Pay fees & slips</button>
                <button class="btn" data-act="goTo" data-arg="att">Attendance calendar</button>
                <button class="btn" data-act="goTo" data-arg="ann">Announcements group</button>
              </div>
            </div>
            <div class="card">
              <h2>Latest group announcement</h2>
              <p>${escapeHtml(groupAnnouncements[groupAnnouncements.length - 1].message)}</p>
              <p class="muted">${escapeHtml(groupAnnouncements[groupAnnouncements.length - 1].sender)} · ${escapeHtml(groupAnnouncements[groupAnnouncements.length - 1].dateGroup)}</p>
            </div>
          </div>
        </div>
      `;

      const extraShortcutsHtml = appState.mobShortcutsOpen ? `
        <button class="mob-tile-btn" data-act="goTo" data-arg="fee">
          <span class="mob-tile-icon">₹</span>
          <span class="mob-tile-label">Fees</span>
        </button>
        <button class="mob-tile-btn" data-act="goTo" data-arg="leave">
          <span class="mob-tile-icon">✉</span>
          <span class="mob-tile-label">Leave</span>
        </button>
        <button class="mob-tile-btn" data-act="goTo" data-arg="tt">
          <span class="mob-tile-icon">▦</span>
          <span class="mob-tile-label">Timetable</span>
        </button>
        <button class="mob-tile-btn" data-act="goTo" data-arg="ann">
          <span class="mob-tile-icon">💬</span>
          <span class="mob-tile-label">Updates</span>
        </button>
        <button class="mob-tile-btn" data-act="goTo" data-arg="ev">
          <span class="mob-tile-icon">✦</span>
          <span class="mob-tile-label">Events</span>
        </button>
        <button class="mob-tile-btn" data-act="goTo" data-arg="docs">
          <span class="mob-tile-icon">📄</span>
          <span class="mob-tile-label">Documents</span>
        </button>
        <button class="mob-tile-btn" data-act="goTo" data-arg="help">
          <span class="mob-tile-icon">?</span>
          <span class="mob-tile-label">Helpdesk</span>
        </button>
      ` : '';

      const slideContentHtml = appState.mobSlide === 0
        ? `<img src="assets/swaminarayan-university-gate.jpeg" alt="Swaminarayan University main gate">`
        : `<img src="assets/swaminarayan-university-campus.webp" alt="Swaminarayan University campus buildings and grounds">`;

      const mobileDashboardHtml = `
        <div class="mob-dashboard">
          <div class="mob-greeting-row">
            <div>
              <h1 class="mob-hello">Hello, ${escapeHtml(upperName)}</h1>
              <div class="mob-sub">${escapeHtml(userProfiles.s.subtitle)}</div>
            </div>
            <div class="mob-holiday">
              <div class="mob-holiday-title">Upcoming Holidays</div>
              <div class="mob-holiday-date">Christmas 25-12-2026</div>
            </div>
          </div>

          <div class="mob-quick-grid">
            <button class="mob-tile-btn" data-act="goTo" data-arg="att">
              <span class="mob-tile-icon">📅</span>
              <span class="mob-tile-label">Attendance</span>
            </button>
            ${extraShortcutsHtml}
          </div>

          <div class="mob-expand-row">
            <span class="mob-expand-line"></span>
            <button class="mob-expand-btn" data-act="toggleMobileShortcuts" aria-label="Toggle quick shortcuts">
              <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1"></rect><rect x="14" y="4" width="6" height="6" rx="1"></rect><rect x="4" y="14" width="6" height="6" rx="1"></rect><rect x="14" y="14" width="6" height="6" rx="1"></rect></svg>
            </button>
            <span class="mob-expand-line"></span>
          </div>

          <div class="mob-campus-banner">${slideContentHtml}</div>
          <div class="mob-dots">
            <button class="mob-dot ${appState.mobSlide === 0 ? 'active' : ''}" data-act="setMobileSlide" data-arg="0" aria-label="University photo slide"></button>
            <button class="mob-dot ${appState.mobSlide === 1 ? 'active' : ''}" data-act="setMobileSlide" data-arg="1" aria-label="University campus photo slide"></button>
          </div>

          <div class="mob-att-row">
            <div class="row" style="gap: 14px; flex-wrap: nowrap">
              <div class="mob-att-ring">
                <svg viewBox="0 0 68 68" aria-hidden="true">
                  <circle cx="34" cy="34" r="${ringRadius}" fill="none" stroke="var(--border)" stroke-width="5"></circle>
                  <circle cx="34" cy="34" r="${ringRadius}" fill="none" stroke="var(--primary)" stroke-width="5" stroke-dasharray="${ringCirc.toFixed(1)}" stroke-dashoffset="${ringOffset.toFixed(1)}" stroke-linecap="round"></circle>
                </svg>
                <span class="mob-att-ring-text">${overallAtt}%</span>
              </div>
              <div>
                <div style="font-weight: 800; font-size: 16px">Your Attendance</div>
                <div class="muted">Till Yesterday</div>
              </div>
            </div>
            <button class="mob-view-btn" data-act="goTo" data-arg="att">VIEW</button>
          </div>

          <div class="mob-result-card">
            <div class="mob-result-title">Results</div>
            <div class="mob-result-actions">
              <button class="mob-result-action" data-act="openResults" data-arg="Semester Results">Semester</button>
              <button class="mob-result-action" data-act="openResults" data-arg="Weekly Tests">Weekly tests</button>
              <button class="mob-result-action" data-act="openResults" data-arg="Full History">Full history</button>
            </div>
          </div>

          <div class="mob-quote-banner">
            <img src="assets/swaminarayan-university-gate.jpeg" alt="" aria-hidden="true">
            <span>Don’t wish for it. Work for it.</span>
          </div>
        </div>
      `;

      return pcDashboardHtml + mobileDashboardHtml;
    }

    if (appState.role === 'f') {
      const pendingCount = facultyLeaveRequests.filter(item => item.status === 'Pending').length;
      return `
        <div class="dash-eyebrow">FACULTY WORKSPACE</div>
        <div class="dash-header-row">
          <div>
            <h1>Welcome, Dr. Rao</h1>
            <div class="muted">Teaching overview & student requests</div>
          </div>
          <button class="btn small primary" data-act="goTo" data-arg="ann">View updates</button>
        </div>
        <div class="dash-hero-card">
          <div>
            <div class="dash-hero-tag">FACULTY HUB</div>
            <h2 class="dash-hero-title">Good morning, Dr. Rao 👋</h2>
            <p class="dash-hero-sub">You have 3 classes today and ${pendingCount} pending student leave request(s) to review.</p>
            <button class="dash-hero-btn" data-act="goTo" data-arg="mark">Mark attendance →</button>
          </div>
          <div class="dash-uni-frame">
            <img class="dash-uni-img" src="assets/swaminarayan-university-gate.jpeg" alt="Swaminarayan University main gate">
            <div class="dash-uni-caption">
              <span>Swaminarayan University</span>
              <span>Main Campus</span>
            </div>
          </div>
        </div>
        <div class="grid">
          ${createStatCard('Classes today', '3', 'Next: 11:00 Database Systems')}
          ${createStatCard('Pending leave requests', pendingCount, 'Needs review')}
          ${createStatCard('Assignments to grade', '14', 'OS Lab 2')}
        </div>
        <div class="row">
          <button class="btn primary" data-act="goTo" data-arg="mark">Mark attendance</button>
          <button class="btn" data-act="goTo" data-arg="fleave">Review leave</button>
          <button class="btn" data-act="goTo" data-arg="ann">Announcements group</button>
        </div>
      `;
    }

    return `
      <div class="dash-eyebrow">ADMIN WORKSPACE</div>
      <div class="dash-header-row">
        <div>
          <h1>Administration</h1>
          <div class="muted">Campus-wide operations at a glance</div>
        </div>
        <button class="btn small primary" data-act="goTo" data-arg="ann">View updates</button>
      </div>
      <div class="dash-hero-card">
        <div>
          <div class="dash-hero-tag">ADMINISTRATION</div>
          <h2 class="dash-hero-title">Campus Control Center</h2>
          <p class="dash-hero-sub">Manage student records, leave approvals, fee reconciliation, and campus announcements.</p>
          <button class="dash-hero-btn" data-act="goTo" data-arg="stu">Manage students →</button>
        </div>
        <div class="dash-uni-frame">
          <img class="dash-uni-img" src="assets/swaminarayan-university-gate.jpeg" alt="Swaminarayan University main gate">
          <div class="dash-uni-caption">
            <span>Swaminarayan University</span>
            <span>Main Campus</span>
          </div>
        </div>
      </div>
      <div class="grid">
        ${createStatCard('Students', students.length + ' shown', '1,248 total')}
        ${createStatCard('Fees collected', '82%', '₹4.1 cr this term')}
        ${createStatCard('Open approvals', '5', '3 leave · 2 disputes')}
        ${createStatCard('Avg attendance', '76%', 'Policy: 75%')}
      </div>
      <div class="row">
        <button class="btn primary" data-act="goTo" data-arg="stu">Manage students</button>
        <button class="btn" data-act="goTo" data-arg="ann">Announcements group</button>
        <button class="btn" data-act="goTo" data-arg="aud">View audit log</button>
      </div>
    `;
  },

  results: function () {
    const currentTab = appState.activeTabs.results || 'Semester Results';
    const resultsTabs = ['Semester Results', 'Weekly Tests', 'Full History'].map(function (tab) {
      return `<button aria-pressed="${tab === currentTab}" data-tab="results|${tab}">${tab === 'Semester Results' ? 'Semester' : tab === 'Weekly Tests' ? 'Weekly tests' : 'Full history'}</button>`;
    }).join('');
    const semesterRows = semesterResults.map(result => `
      <tr>
        <td data-label="Semester">${escapeHtml(result.semester)}</td>
        <td data-label="Academic year">${escapeHtml(result.year)}</td>
        <td data-label="Published">${escapeHtml(result.date)}</td>
        <td data-label="SGPA">${result.sgpa}</td>
        <td data-label="CGPA">${result.cgpa}</td>
        <td data-label="Credits">${result.credits}</td>
      </tr>
    `).join('');
    const weeklyRows = weeklyTestResults.map(result => `
      <tr>
        <td data-label="Date">${escapeHtml(result.date)}</td>
        <td data-label="Semester">${escapeHtml(result.semester)}</td>
        <td data-label="Subject">${escapeHtml(result.subject)}</td>
        <td data-label="Test">${escapeHtml(result.test)}</td>
        <td data-label="Score" class="result-score">${escapeHtml(result.score)}</td>
      </tr>
    `).join('');
    const historyRows = [
      ...semesterResults.map(result => ({
        date: result.date,
        category: 'Semester result',
        record: `${result.semester} · ${result.year}`,
        score: `SGPA ${result.sgpa} · CGPA ${result.cgpa}`
      })),
      ...weeklyTestResults.map(result => ({
        date: result.date,
        category: 'Weekly test',
        record: `${result.semester} · ${result.subject} · ${result.test}`,
        score: result.score
      }))
    ].sort((a, b) => a.date.localeCompare(b.date)).map(result => `
      <tr>
        <td>${escapeHtml(result.date)}</td>
        <td>${escapeHtml(result.category)}</td>
        <td>${escapeHtml(result.record)}</td>
        <td>${escapeHtml(result.score)}</td>
      </tr>
    `).join('');

    let tableHtml = '';
    if (currentTab === 'Semester Results') {
      tableHtml = `<section class="results-intro card"><div><p class="eyebrow">Academic performance</p><h2>Semester results</h2><p class="muted">Your published SGPA and cumulative performance, semester by semester.</p></div><div class="results-kpis"><span><b>8.2</b>Current CGPA</span><span><b>8.4</b>Latest SGPA</span></div></section><div class="card table-wrap"><table class="results-table"><thead><tr><th>Semester</th><th>Academic year</th><th>Published</th><th>SGPA</th><th>CGPA</th><th>Credits</th></tr></thead><tbody>${semesterRows}</tbody></table></div>`;
    } else if (currentTab === 'Weekly Tests') {
      tableHtml = `<section class="results-intro card"><div><p class="eyebrow">Continuous assessment</p><h2>Weekly test results</h2><p class="muted">Scores are shown out of 20 and remain available with your semester record.</p></div><div class="results-kpis"><span><b>19 / 20</b>Latest score</span><span><b>17.1 / 20</b>Average</span></div></section><div class="card table-wrap"><table class="results-table weekly-results-table"><thead><tr><th>Date</th><th>Semester</th><th>Subject</th><th>Test</th><th>Score</th></tr></thead><tbody>${weeklyRows}</tbody></table></div>`;
    } else {
      tableHtml = `<div class="card table-wrap"><table><thead><tr><th>Date</th><th>Record type</th><th>Result</th><th>Score</th></tr></thead><tbody>${historyRows}</tbody></table></div>`;
    }

    return `
      <h1>Results</h1>
      <p class="muted">Academic record from your first day of college, 1 August 2022, through the latest published result.</p>
      <div class="results-switcher" role="group" aria-label="Result record type">${resultsTabs}</div>
      ${tableHtml}
    `;
  },

  // --- Attendance with Interactive Calendar & Day Routine ---
  att: function () {
    const cardsHtml = subjects.map(function ([subjectName, percent]) {
      const statusBadge = percent < 75
        ? '<span class="badge warn">! Low</span>'
        : '<span class="badge ok">✓ On track</span>';
      return `
        <div class="card">
          <div class="row between">
            <h3>${subjectName}</h3>
            ${statusBadge}
          </div>
          <div class="big-number">${percent}%</div>
          ${createProgressBar(percent)}
          <button class="btn small" data-act="requestCorrection" data-arg="${subjectName}">Request correction</button>
        </div>
      `;
    }).join('');

    return `
      <h1>Attendance</h1>
      <p class="muted">Policy minimum: 75% · Click any date on the calendar to view that day’s class routine.</p>
      ${buildAttendanceCalendarHtml()}
      <h2 style="margin-top: 24px">Subject summary</h2>
      <div class="grid">${cardsHtml}</div>
    `;
  },

  // --- Fees with Virtually Signed Payment Slip ---
  fee: function () {
    const totalFee = feeItems.reduce((sum, item) => sum + item[1], 0);
    const feeRows = feeItems.map(item => `
      <tr>
        <td>${item[0]}</td>
        <td>₹${item[1].toLocaleString('en-IN')}</td>
      </tr>
    `).join('');

    const txRows = feeTransactions.map((tx, index) => `
      <tr>
        <td>
          <div style="font-weight: 700">${escapeHtml(tx.term)}</div>
          <div class="muted">${escapeHtml(tx.receiptId)} · ${escapeHtml(tx.date)} · ${escapeHtml(tx.method)}</div>
        </td>
        <td>₹${tx.amount.toLocaleString('en-IN')}</td>
        <td>${createBadge(tx.status)}</td>
        <td>
          <button class="btn small primary" data-act="viewPaymentSlip" data-arg="${index}">Signed slip</button>
        </td>
      </tr>
    `).join('');

    return `
      <h1>Fees</h1>
      <div class="grid">
        <div class="card">
          <h2>Fee breakdown</h2>
          <table>
            <tbody>
              ${feeRows}
              <tr>
                <th>Total due</th>
                <th>₹${totalFee.toLocaleString('en-IN')}</th>
              </tr>
            </tbody>
          </table>
          <button class="btn primary" style="margin-top: 12px" data-act="payFees">Pay now</button>
        </div>
        <div class="card table-wrap">
          <h2>Transactions & signed slips</h2>
          <table>
            <tbody>${txRows}</tbody>
          </table>
        </div>
      </div>
    `;
  },

  // --- Leave with Month / Semester / Overall College Time Tracker & Filter ---
  leave: function () {
    const monthOptions = [
      ['2026-11', 'November 2026'],
      ['2026-12', 'December 2026'],
      ['2026-10', 'October 2026'],
      ['2026-09', 'September 2026'],
      ['2026-03', 'March 2026'],
      ['2025-09', 'September 2025']
    ];

    // Add any newly submitted month dynamically if not in preset list
    studentLeaves.forEach(function (leave) {
      if (!monthOptions.some(m => m[0] === leave.monthKey)) {
        monthOptions.unshift([leave.monthKey, leave.monthKey]);
      }
    });

    let filteredLeaves = studentLeaves;
    let scopeLabel = 'Overall college time';

    if (appState.leaveScope === 'month') {
      filteredLeaves = studentLeaves.filter(l => l.monthKey === appState.leaveMonth);
      const found = monthOptions.find(m => m[0] === appState.leaveMonth);
      scopeLabel = found ? found[1] : appState.leaveMonth;
    } else if (appState.leaveScope === 'semester') {
      filteredLeaves = studentLeaves.filter(l => l.semester === 'Sem 5');
      scopeLabel = 'Current semester (Sem 5)';
    }

    const approvedDays = filteredLeaves.filter(l => l.status === 'Approved').reduce((s, l) => s + l.days, 0);
    const pendingDays = filteredLeaves.filter(l => l.status === 'Pending').reduce((s, l) => s + l.days, 0);
    const totalRequestedDays = filteredLeaves.filter(l => l.status !== 'Rejected').reduce((s, l) => s + l.days, 0);
    const currentMonthDays = studentLeaves
      .filter(l => l.monthKey === '2026-11' && l.status === 'Approved')
      .reduce((s, l) => s + l.days, 0);

    const rowsHtml = filteredLeaves.length
      ? filteredLeaves.map(leave => `
        <tr>
          <td>${leave.id}</td>
          <td>${escapeHtml(leave.reason)}</td>
          <td>${escapeHtml(leave.dates)} <span class="muted">(${escapeHtml(leave.semester)})</span></td>
          <td>${leave.days}</td>
          <td>${createBadge(leave.status)}</td>
          <td><button class="btn small" data-act="viewLeaveDetails" data-arg="${leave.id}">Details</button></td>
        </tr>
      `).join('')
      : `<tr><td colspan="6" class="muted">No leave records found for ${escapeHtml(scopeLabel)}.</td></tr>`;

    return `
      <div class="row between">
        <h1>Leave tracker</h1>
        <button class="btn primary" data-act="openLeaveForm">Apply for leave</button>
      </div>

      <div class="filter-bar">
        <button class="btn small ${appState.leaveScope === 'month' ? 'primary' : ''}" data-act="setLeaveScope" data-arg="month">Entire month</button>
        <button class="btn small ${appState.leaveScope === 'semester' ? 'primary' : ''}" data-act="setLeaveScope" data-arg="semester">Entire semester</button>
        <button class="btn small ${appState.leaveScope === 'overall' ? 'primary' : ''}" data-act="setLeaveScope" data-arg="overall">Overall college time</button>
        ${appState.leaveScope === 'month' ? `
          <select id="leave-month-select" aria-label="Select month" style="width: auto; min-height: 36px">
            ${monthOptions.map(([val, text]) => `<option value="${val}" ${val === appState.leaveMonth ? 'selected' : ''}>${text}</option>`).join('')}
          </select>
        ` : ''}
      </div>

      <div class="grid">
        ${createStatCard('Approved leaves (' + scopeLabel + ')', approvedDays + ' days', filteredLeaves.length + ' application(s)')}
        ${createStatCard('Taken this month (Nov 2026)', currentMonthDays + ' days', 'Monthly tracker')}
        ${createStatCard('Total active (excl. rejected)', totalRequestedDays + ' days', pendingDays + ' day(s) pending')}
      </div>

      <div class="card table-wrap" style="margin-top: 16px">
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Reason</th><th>Dates & Term</th><th>Days</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  },

  tt: function () {
    const activeDay = appState.activeTabs.tt || 'Mon';
    const classCards = weeklyTimetable[activeDay].map(item => `
      <div class="card">
        <div class="heading" style="font-weight: 700">${item[0]}</div>
        <h3>${item[1]}</h3>
        <div class="muted">${item[2]}</div>
      </div>
    `).join('');

    return `
      <h1>Timetable</h1>
      ${createTabs('tt', Object.keys(weeklyTimetable))}
      <div class="grid">${classCards}</div>
    `;
  },

  // --- WhatsApp-Style College Announcements Group ---
  ann: function () {
    const categories = ['All', 'Administration', 'Faculty', 'Events', 'Urgent'];
    const filtered = appState.annFilter === 'All'
      ? groupAnnouncements
      : groupAnnouncements.filter(item => item.category === appState.annFilter);

    let lastDateGroup = '';
    const bubblesHtml = filtered.map(function (item) {
      let divider = '';
      if (item.dateGroup !== lastDateGroup) {
        divider = `<div class="wa-date-divider">${escapeHtml(item.dateGroup)}</div>`;
        lastDateGroup = item.dateGroup;
      }

      return `
        ${divider}
        <div class="wa-bubble ${item.isSelf ? 'self' : ''}">
          <div class="wa-sender">
            <span>${escapeHtml(item.sender)}</span>
            <span class="badge info">${escapeHtml(item.category)}</span>
          </div>
          <div style="font-weight: 700; margin-bottom: 4px">${escapeHtml(item.title)}</div>
          <div>${escapeHtml(item.message)}</div>
          <div class="wa-meta">
            <div class="wa-reactions">
              <button class="wa-react-btn ${item.liked ? 'active' : ''}" data-act="reactAnnouncement" data-arg="${item.id}|like">
                👍 ${item.likes}
              </button>
              <button class="wa-react-btn ${item.isNoted ? 'active' : ''}" data-act="reactAnnouncement" data-arg="${item.id}|note">
                ✓ Noted ${item.noted}
              </button>
            </div>
            <span>${escapeHtml(item.time)}</span>
          </div>
        </div>
      `;
    }).join('');

    const filterBtns = categories.map(cat => `
      <button class="btn small ${appState.annFilter === cat ? 'primary' : ''}" data-act="filterAnnouncements" data-arg="${cat}">${cat}</button>
    `).join('');

    return `
      <div class="row between">
        <h1>Announcements group</h1>
        ${appState.role !== 's' ? '<button class="btn primary" data-act="openOfficialAnnouncementModal">+ Official post</button>' : ''}
      </div>
      <div class="filter-bar">${filterBtns}</div>
      <div class="wa-shell">
        <div class="wa-header">
          <div class="wa-group-info">
            <div class="wa-avatar">C1</div>
            <div>
              <div style="font-weight: 800; font-size: 16px">CampusOne Official Updates</div>
              <div style="font-size: 12px; opacity: 0.9">College Group · Administration, Faculty & 1,248 Students</div>
            </div>
          </div>
          <span class="badge" style="color: #fff; border-color: rgba(255,255,255,0.6)">● Live Feed</span>
        </div>
        <div class="wa-feed" id="wa-feed">
          ${bubblesHtml || '<div class="muted" style="text-align: center">No announcements in this category yet.</div>'}
        </div>
        <div class="wa-composer">
          <input id="wa-quick-msg" placeholder="${appState.role === 's' ? 'Ask a question or post a student update to the group…' : 'Send a quick update to the college group…'}">
          <button class="btn primary small" data-act="sendGroupMessage">Send</button>
        </div>
      </div>
    `;
  },

  ev: function () {
    const eventCards = campusEvents.map((eventItem, index) => `
      <div class="card">
        <span class="badge info">${eventItem[1]}</span>
        <h3 style="margin-top: 8px">${eventItem[0]}</h3>
        <p class="muted">${eventItem[2]}</p>
        <button class="btn ${eventItem[3] ? '' : 'primary'} small" data-act="toggleEventReg" data-arg="${index}">
          ${eventItem[3] ? 'Cancel registration' : 'Register'}
        </button>
      </div>
    `).join('');

    return `<h1>Events</h1><div class="grid">${eventCards}</div>`;
  },

  docs: function () {
    if (!studentDocuments.length) {
      return `
        <h1>Documents</h1>
        <div class="card">
          <h2>No records found</h2>
          <p class="muted">You have no documents yet.</p>
        </div>
      `;
    }

    const docCards = studentDocuments.map((docName, index) => `
      <div class="card">
        <h3>${docName}</h3>
        <p class="muted">Verified · private to you</p>
        <div class="row">
          <button class="btn small" data-act="previewDocument" data-arg="${index}">Preview</button>
          <button class="btn small" data-act="deleteDocument" data-arg="${index}">Delete</button>
        </div>
      </div>
    `).join('');

    return `<h1>Documents</h1><div class="grid">${docCards}</div>`;
  },

  proj: function () {
    const projectCards = studentProjects.map((project, index) => `
      <div class="card">
        <h3>${project[0]}</h3>
        <p class="muted">${project[1]}</p>
        <button class="btn small" data-act="viewProjectDetails" data-arg="${index}">Details</button>
      </div>
    `).join('');

    return `<h1>Academic projects</h1><div class="grid">${projectCards}</div>`;
  },

  help: function () {
    return `
      <h1>Helpdesk</h1>
      <div class="grid">
        <div class="card">
          <h2>New request</h2>
          <label for="help-subject">Subject</label>
          <input id="help-subject">
          <div class="error-msg" id="help-error"></div>
          <label for="help-message">Details</label>
          <textarea id="help-message" rows="3"></textarea>
          <button class="btn primary" style="margin-top: 12px" data-act="submitTicket">Submit request</button>
        </div>
        <div class="card">
          <h2>Your requests</h2>
          <table>
            <tbody>
              <tr>
                <td>H-298 · ID card reissue</td>
                <td>${createBadge('In review')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  set: function () {
    return `
      <h1>Settings</h1>
      <div class="card" style="max-width: 480px">
        <h2>Appearance</h2>
        <p class="muted">Theme automatically follows your device’s system appearance setting.</p>
        <button class="btn danger" style="margin-top: 12px" data-act="logout">Log out</button>
      </div>
    `;
  },

  pop: function () {
    const alertCards = alertLibrary.map((alertItem, index) => `
      <button class="card" style="text-align: left; cursor: pointer" data-act="previewAlert" data-arg="${index}">
        <span class="badge ${alertItem[1]}">${STATUS_ICONS[alertItem[1]]} ${index + 1}</span>
        <h3 style="margin-top: 8px">${alertItem[0]}</h3>
      </button>
    `).join('');

    return `
      <h1>Alert library</h1>
      <p class="muted">All 40 feedback states. Select one to preview it. Each uses an icon, a title and clear status text, so colour is never the only signal.</p>
      <div class="grid">${alertCards}</div>
    `;
  },

  more: function () {
    return `
      <h1>All modules</h1>
      <div class="card">
        <h2>Not built yet</h2>
        <p><b>Student:</b> e-content library, fee dispute portal, correction status tracking.</p>
        <p><b>Faculty:</b> course content upload, marks entry, student directory.</p>
        <p><b>Admin:</b> roles and permissions, scholarships, notification campaigns, data export.</p>
      </div>
    `;
  },

  // --- Student Views ---
  's:asg': function () {
    const assignments = facultyAssignments.slice().sort(function (a, b) {
      return new Date(a.due) - new Date(b.due);
    });
    const today = new Date('2026-11-27T00:00:00');
    const assignmentCards = assignments.map(function (assignment) {
      const dueDate = new Date(assignment.due + 'T00:00:00');
      const daysLeft = Math.ceil((dueDate - today) / 86400000);
      const deadlineLabel = daysLeft < 0 ? 'Deadline passed' : daysLeft === 0 ? 'Due today' : daysLeft === 1 ? 'Due tomorrow' : daysLeft + ' days left';
      const deadlineTone = daysLeft <= 1 ? 'warn' : 'ok';
      return `
        <article class="assignment-card">
          <div class="assignment-card-top">
            <div><div class="assignment-subject">${escapeHtml(assignment.subject || 'Course work')}</div><h2>${escapeHtml(assignment.title)}</h2></div>
            <span class="badge ${deadlineTone}">${deadlineLabel}</span>
          </div>
          <div class="assignment-deadline">Deadline: <b>${dueDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</b></div>
          <button class="btn small primary" data-act="viewAssignment" data-arg="${facultyAssignments.indexOf(assignment)}">View assignment</button>
        </article>`;
    }).join('');
    return `
      <div class="row between assignment-heading"><div><h1>Daily assignments</h1><p class="muted">Your faculty’s active work and upcoming deadlines.</p></div><span class="badge">${assignments.length} active</span></div>
      <div class="assignment-list">${assignmentCards || '<div class="card"><p class="muted">No assignments have been posted yet.</p></div>'}</div>`;
  },

  // --- Faculty Views ---
  'f:mark': function () {
    const presentCount = classRoster.filter(student => student.present).length;
    const rowsHtml = classRoster.map((student, index) => `
      <tr>
        <td>${student.name}</td>
        <td>
          <label class="switch-label" style="margin: 0">
            <input type="checkbox" style="width: 24px; min-height: 24px" data-act="toggleStudentPresent" data-arg="${index}" ${student.present ? 'checked' : ''}>
            ${student.present ? 'Present' : 'Absent'}
          </label>
        </td>
      </tr>
    `).join('');

    return `
      <h1>Mark attendance</h1>
      <p class="muted">Database Systems · Lab 3 · ${presentCount}/${classRoster.length} present</p>
      <div class="card table-wrap">
        <table><tbody>${rowsHtml}</tbody></table>
      </div>
      <button class="btn primary" style="margin-top: 16px" data-act="submitAttendance">Review & submit</button>
    `;
  },

  'f:fleave': function () {
    const rowsHtml = facultyLeaveRequests.map((item, index) => `
      <tr>
        <td>${item.who}</td>
        <td>${item.reason}</td>
        <td>${item.dates}</td>
        <td>${createBadge(item.status)}</td>
        <td>
          ${item.status === 'Pending' ? `
            <div class="row">
              <button class="btn small primary" data-act="decideLeave" data-arg="${index}|Approved">Approve</button>
              <button class="btn small" data-act="decideLeave" data-arg="${index}|Rejected">Reject</button>
            </div>
          ` : ''}
        </td>
      </tr>
    `).join('');

    return `
      <h1>Leave requests</h1>
      <div class="card table-wrap">
        <table>
          <thead>
            <tr><th>Student</th><th>Reason</th><th>Dates</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  },

  'f:asg': function () {
    const rows = facultyAssignments.map((assignment, index) => createTableRow([
      assignment.title,
      assignment.subject || 'Course work',
      new Date(assignment.due + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      assignment.submissions,
      assignment.graded >= assignment.submissions ? createBadge('Approved', 'Graded') : createBadge('Pending'),
      `<button class="btn small" data-act="gradeAssignment" data-arg="${index}">Grade</button>`
    ]));

    return `
      <div class="row between">
        <h1>Assignments</h1>
        <button class="btn primary" data-act="createAssignment">Create assignment</button>
      </div>
      ${createTableCard('Published assignments', ['Title', 'Course', 'Deadline', 'Submissions', 'Status', ''], rows)}
    `;
  },

  'f:sched': function () {
    return `
      <h1>My teaching schedule</h1>
      ${createTableCard('This week', ['Day', 'Time', 'Class', 'Room'], timetableEntries.map(createTableRow))}
    `;
  },

  // --- Admin Views ---
  'a:asg': function () {
    const rows = facultyAssignments.map((assignment, index) => createTableRow([
      assignment.title,
      assignment.subject || 'Course work',
      new Date(assignment.due + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      `<button class="btn small" data-act="viewAssignment" data-arg="${index}">Preview</button>`
    ]));
    return `
      <div class="row between">
        <div><h1>Assignment management</h1><p class="muted">Publish work and deadlines for students.</p></div>
        <button class="btn primary" data-act="createAssignment">Add assignment</button>
      </div>
      ${createTableCard('Published assignments', ['Title', 'Course', 'Deadline', ''], rows)}
    `;
  },

  'a:stu': function () {
    const query = appState.studentSearch.toLowerCase();
    const filtered = students.filter(student =>
      (student.name + student.dept + student.id).toLowerCase().includes(query)
    );

    filtered.sort(function (a, b) {
      return appState.studentSort === 'att'
        ? b.att - a.att
        : a.name.localeCompare(b.name);
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / 5));
    appState.studentPage = Math.min(appState.studentPage, totalPages);
    const pageRows = filtered.slice((appState.studentPage - 1) * 5, appState.studentPage * 5);

    const tableSection = pageRows.length
      ? `
        <div class="card table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Name</th><th>Dept</th><th>Attendance</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              ${pageRows.map(student => `
                <tr>
                  <td>${student.id}</td>
                  <td>${student.name}</td>
                  <td>${student.dept}</td>
                  <td>${student.att}%</td>
                  <td><span class="badge ${student.status === 'Active' ? 'ok' : 'warn'}">${student.status}</span></td>
                  <td><button class="btn small" data-act="openStudentForm" data-arg="${students.indexOf(student)}">Edit</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `
      : `
        <div class="card">
          <h2>No results</h2>
          <p class="muted">Nothing matches “${escapeHtml(appState.studentSearch)}”.</p>
        </div>
      `;

    return `
      <div class="row between">
        <h1>Students</h1>
        <button class="btn primary" data-act="openStudentForm" data-arg="-1">Add student</button>
      </div>
      <div class="row" style="margin: 12px 0">
        <input id="student-search" placeholder="Search name, ID or department" aria-label="Search students" value="${escapeHtml(appState.studentSearch)}" style="max-width: 320px">
        <select id="student-sort" aria-label="Sort" style="width: auto">
          <option value="name" ${appState.studentSort === 'name' ? 'selected' : ''}>Sort by name</option>
          <option value="att" ${appState.studentSort === 'att' ? 'selected' : ''}>Sort by attendance</option>
        </select>
      </div>
      ${tableSection}
      <div class="row" style="margin-top: 12px">
        <button class="btn small" data-act="paginateStudents" data-arg="-1" ${appState.studentPage <= 1 ? 'disabled' : ''}>Previous</button>
        <span class="muted">Page ${appState.studentPage} of ${totalPages}</span>
        <button class="btn small" data-act="paginateStudents" data-arg="1" ${appState.studentPage >= totalPages ? 'disabled' : ''}>Next</button>
      </div>
    `;
  },

  'a:aleave': function () {
    return PAGE_VIEWS['f:fleave']().replace('Leave requests', 'Leave applications overview');
  },

  'a:fees': function () {
    const rows = feeReconciliation.map((batch, index) => createTableRow([
      batch[0],
      batch[1],
      batch[2] ? createBadge('Paid', 'Matched') : createBadge('Pending'),
      batch[2] ? '' : `<button class="btn small primary" data-act="reconcileBatch" data-arg="${index}">Mark matched</button>`
    ]));

    return `
      <h1>Fee management</h1>
      <div class="grid">
        ${createStatCard('Collected', '₹4.1 cr', '82% of target')}
        ${createStatCard('Pending', '₹90 lakh', '218 students')}
        ${createStatCard('Disputes', '2', 'Awaiting review')}
      </div>
      ${createTableCard('Reconciliation', ['Batch', 'Amount', 'Status', ''], rows)}
      <button class="btn" style="margin-top: 12px" data-act="reviewDispute">Review payment dispute</button>
    `;
  },

  'a:evt': function () {
    const rows = adminEvents.map((eventItem, index) => createTableRow([
      eventItem.name,
      eventItem.date,
      eventItem.venue,
      `<span class="badge ${eventItem.published ? 'ok' : 'warn'}">${eventItem.published ? '✓ Published' : '… Draft'}</span>`,
      eventItem.published ? '' : `<button class="btn small primary" data-act="publishEvent" data-arg="${index}">Publish</button>`
    ]));

    return `
      <div class="row between">
        <h1>Event management</h1>
        <button class="btn primary" data-act="createAdminEvent">Create event</button>
      </div>
      ${createTableCard('Events', ['Event', 'Date', 'Venue', 'Status', ''], rows)}
    `;
  },

  'a:tte': function () {
    return `
      <div class="row between">
        <h1>Timetable management</h1>
        <button class="btn primary" data-act="createTimetableEntry">Create entry</button>
      </div>
      ${createTableCard('Entries', ['Day', 'Time', 'Class', 'Room'], timetableEntries.map(createTableRow))}
    `;
  },

  'a:rep': function () {
    return `
      <h1>Reports</h1>
      <div class="card" style="max-width: 480px">
        <label for="report-type">Report</label>
        <select id="report-type">
          <option>Attendance by department</option>
          <option>Fee collection</option>
          <option>Leave summary</option>
        </select>
        <label for="report-period">Period</label>
        <select id="report-period">
          <option>This month</option>
          <option>This semester</option>
        </select>
        <div class="row" style="margin-top: 12px">
          <button class="btn primary" data-act="showToastMsg" data-arg="Report generated: 142 rows">Run report</button>
          <button class="btn" data-act="showToastMsg" data-arg="Export is prototype-only">Export</button>
        </div>
      </div>
    `;
  },

  'a:aud': function () {
    return `
      <h1>Audit log</h1>
      ${createTableCard('Recent activity', ['Time', 'Actor', 'Action'], auditLogs.map(createTableRow))}
    `;
  }
};

/* --------------------------------------------------------------------------
   9. USER ACTIONS & BUSINESS LOGIC
   -------------------------------------------------------------------------- */

function calculateLeaveDays(startStr, endStr, durationType) {
  if (!startStr || !endStr || endStr < startStr) {
    return null;
  }

  let workingDays = 0;
  const endDate = new Date(endStr);
  for (let current = new Date(startStr); current <= endDate; current.setDate(current.getDate() + 1)) {
    const dayOfWeek = current.getDay();
    const isoDate = current.toISOString().slice(0, 10);
    if (dayOfWeek !== 0 && dayOfWeek !== 6 && isoDate.slice(5) !== '12-25') {
      workingDays++;
    }
  }

  if (!workingDays) {
    return null;
  }
  return durationType === 'h' ? Math.max(0.5, workingDays - 0.5) : workingDays;
}

function renderSlipHtml(tx) {
  const profile = userProfiles.s;
  const itemRows = tx.items.map(([label, amt]) => `
    <tr>
      <td>${escapeHtml(label)}</td>
      <td style="text-align: right">₹${amt.toLocaleString('en-IN')}</td>
    </tr>
  `).join('');

  const sigPaths = [
    'M6 24 C18 6, 30 28, 46 14 C58 4, 72 26, 92 12 C104 6, 118 22, 132 16',
    'M8 20 C24 30, 34 4, 52 18 C68 28, 84 8, 102 20 C114 26, 124 10, 134 14'
  ];

  const sigHtml = tx.signers.map((signer, idx) => `
    <div class="sig-box">
      <svg class="sig-svg" viewBox="0 0 140 34" aria-hidden="true">
        <path d="${sigPaths[idx % sigPaths.length]}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      </svg>
      <div style="font-weight: 800">${escapeHtml(signer.name)}</div>
      <div class="muted">${escapeHtml(signer.title)}</div>
      <div class="muted" style="font-size: 11px; margin-top: 2px">Digitally signed · ${escapeHtml(signer.sigId)}</div>
      <div class="muted" style="font-size: 11px">${escapeHtml(signer.time)}</div>
    </div>
  `).join('');

  return `
    <div class="slip-paper" id="official-payment-slip">
      <div class="slip-header">
        <div>
          <div style="font-weight: 800; font-size: 17px">Campus Connect University</div>
          <div class="muted">Official Fee Payment Slip · Receipt ${escapeHtml(tx.receiptId)}</div>
        </div>
        <div class="slip-seal">✓ Digitally Signed</div>
      </div>

      <div class="slip-meta-grid">
        <div><span class="muted">Student:</span><br><b>${escapeHtml(profile.name)}</b> (${escapeHtml(profile.id)})</div>
        <div><span class="muted">Term:</span><br><b>${escapeHtml(tx.term)}</b></div>
        <div><span class="muted">Payment Date:</span><br><b>${escapeHtml(tx.date)}</b></div>
        <div><span class="muted">Method & Status:</span><br><b>${escapeHtml(tx.method)} · ${escapeHtml(tx.status)}</b></div>
      </div>

      <table>
        <thead>
          <tr><th>Fee Component</th><th style="text-align: right">Amount</th></tr>
        </thead>
        <tbody>
          ${itemRows}
          <tr>
            <th>Total Paid</th>
            <th style="text-align: right">₹${tx.amount.toLocaleString('en-IN')}</th>
          </tr>
        </tbody>
      </table>

      <div class="slip-signatures">${sigHtml}</div>
    </div>
  `;
}

const ACTIONS = {
  goTo: function (pageKey) {
    navigateTo(pageKey);
  },

  viewAssignment: function (indexStr) {
    const assignment = facultyAssignments[Number(indexStr)];
    if (!assignment) return;
    const deadline = new Date(assignment.due + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    showModal({
      title: assignment.title,
      type: 'info',
      text: 'Assignment details',
      body: `<div class="assignment-detail"><p><b>Course:</b> ${escapeHtml(assignment.subject || 'Course work')}</p><p><b>Deadline:</b> ${deadline}</p><p>Complete the assigned work, check your answers, and submit it before the deadline.</p></div>`,
      primary: 'Download assignment',
      secondary: 'Close',
      onPrimary: function () { ACTIONS.downloadAssignment(indexStr); }
    });
  },

  downloadAssignment: function (indexStr) {
    const assignment = facultyAssignments[Number(indexStr)];
    if (!assignment) return;
    const content = `Campus Connect Assignment\n\nTitle: ${assignment.title}\nCourse: ${assignment.subject || 'Course work'}\nDeadline: ${assignment.due}\n\nInstructions:\nComplete the assigned work and submit it before the deadline.`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = assignment.title.replace(/[^a-z0-9]+/gi, '-').replace(/(^-|-$)/g, '').toLowerCase() + '-assignment.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast('Assignment downloaded');
  },

  openResults: function (resultTab) {
    appState.activeTabs.results = resultTab || 'Semester Results';
    navigateTo('results');
  },

  showToastMsg: function (message) {
    showToast(message);
  },

  toggleMobileShortcuts: function () {
    appState.mobShortcutsOpen = !appState.mobShortcutsOpen;
    renderApp();
  },

  setMobileSlide: function (indexStr) {
    appState.mobSlide = Number(indexStr);
    renderApp();
  },

  exportDashboardSummary: function () {
    const profile = userProfiles[appState.role];
    const summaryText = `Campus Connect Summary\nName: ${profile.name} (${profile.id})\nProgram: ${profile.subtitle}\nOverall Attendance: 75%\nFees Due: ₹53,000\nCGPA: 8.4 | SGPA: 8.1 | Backlog: 0\n`;
    const blob = new Blob([summaryText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'campus-summary.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Summary exported (campus-summary.txt)');
  },

  previewAlert: function (index) {
    const item = alertLibrary[index];
    showModal({
      title: item[0],
      type: item[1],
      text: item[2],
      primary: item[3],
      secondary: item[4],
      danger: true
    });
  },

  // --- Profile Modal ---
  openProfileModal: function () {
    const profile = userProfiles[appState.role];
    showModal({
      title: 'My Profile',
      type: 'info',
      wide: true,
      text: `${profile.id} · ${profile.subtitle}`,
      body: `
        <label for="prof-name">Full Name</label>
        <input id="prof-name" value="${escapeHtml(profile.name)}">
        <label for="prof-email">Email</label>
        <input id="prof-email" type="email" value="${escapeHtml(profile.email)}">
        <label for="prof-phone">Phone</label>
        <input id="prof-phone" value="${escapeHtml(profile.phone)}">
        <label for="prof-guardian">Emergency / Office Contact</label>
        <input id="prof-guardian" value="${escapeHtml(profile.guardian)}">
        <div class="error-msg" id="prof-error"></div>
      `,
      primary: 'Save profile',
      secondary: 'Close',
      onPrimary: function (overlay) {
        const newName = overlay.querySelector('#prof-name').value.trim();
        const newEmail = overlay.querySelector('#prof-email').value.trim();
        if (newName.length < 2 || !/^\S+@\S+\.\S+$/.test(newEmail)) {
          overlay.querySelector('#prof-error').textContent = 'Enter a valid name and email address.';
          return false;
        }
        profile.name = newName;
        profile.initials = newName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
        profile.email = newEmail;
        profile.phone = overlay.querySelector('#prof-phone').value.trim();
        profile.guardian = overlay.querySelector('#prof-guardian').value.trim();
        renderApp();
        showToast('Profile updated');
      }
    });
  },

  // --- Auth Actions ---
  switchAuth: function (screen) {
    appState.authScreen = screen;
    renderApp();
  },

  signIn: function () {
    const id = getInputValue('user-id').trim();
    const password = getInputValue('user-password');
    if (!id || !password) {
      return showInlineError('Enter your ID and password.');
    }
    if (password === 'wrong') {
      return showModal({
        title: 'Invalid credentials',
        type: 'error',
        text: 'Check your ID and password, then try again.',
        primary: 'Try again'
      });
    }
    appState.role = getInputValue('user-role') || 's';
    appState.loggedInRole = appState.role;
    appState.page = 'dash';
    appState.authScreen = null;
    // Replay the welcome animation on every fresh student sign-in.
    if (appState.role === 's') appState.mobileIntroSeen = false;
    saveSession(appState.role);
    renderApp();
    showToast('Login successful');
  },

  sendResetLink: function () {
    const email = getInputValue('reset-email');
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return showInlineError('Enter a valid email address.');
    }
    showModal({
      title: 'Password reset link sent',
      type: 'ok',
      text: 'Check your inbox, then enter the code we sent.',
      primary: 'Enter code',
      onPrimary: function () {
        appState.authScreen = 'otp';
        renderApp();
      }
    });
  },

  verifyOtp: function () {
    const code = getInputValue('otp-code');
    if (!/^\d{4}$/.test(code)) {
      return showInlineError('Enter 4 digits.');
    }
    if (code === '0000') {
      return showModal({
        title: 'Incorrect OTP',
        type: 'error',
        text: 'The code doesn’t match.',
        primary: 'Re-enter code'
      });
    }
    appState.authScreen = 'reset';
    renderApp();
  },

  saveNewPassword: function () {
    const newPass = getInputValue('new-password');
    const confirmPass = getInputValue('confirm-password');
    if (newPass.length < 8) {
      return showInlineError('Use at least 8 characters.');
    }
    if (newPass !== confirmPass) {
      return showInlineError('Passwords don’t match.');
    }
    showModal({
      title: 'Changes saved',
      type: 'ok',
      text: 'Password updated. Sign in with the new one.',
      primary: 'Sign in',
      onPrimary: function () {
        appState.authScreen = 'login';
        renderApp();
      }
    });
  },

  logout: function () {
    showModal({
      title: 'Log out?',
      type: 'warn',
      text: 'You’ll need to sign in again.',
      primary: 'Log out',
      secondary: 'Stay signed in',
      onPrimary: function () {
        clearSavedSession();
        appState.authScreen = 'login';
        renderApp();
      }
    });
  },

  // --- Attendance Calendar Actions ---
  selectAttendanceDay: function (dateIso) {
    appState.attSelectedDate = dateIso;
    renderApp();
    const routine = getDayRoutineInfo(dateIso);
    showModal({
      title: 'Day routine',
      text: routine.prettyDate,
      body: buildDayRoutineHtml(dateIso),
      closeIcon: true,
      hideIcon: true
    });
    bindPageEvents();
  },

  changeAttendanceMonth: function (deltaStr) {
    const delta = Number(deltaStr);
    let newMonth = appState.attMonth + delta;
    let newYear = appState.attYear;
    if (newMonth < 0) {
      newMonth = 11;
      newYear--;
    } else if (newMonth > 11) {
      newMonth = 0;
      newYear++;
    }
    appState.attMonth = newMonth;
    appState.attYear = newYear;
    appState.attSelectedDate = formatDateIso(newYear, newMonth, 1);
    renderApp();
  },

  requestCorrection: function (subjectName) {
    showModal({
      title: 'Attendance correction',
      text: subjectName,
      body: `
        <label for="corr-date">Date</label>
        <input type="date" id="corr-date" value="${escapeHtml(appState.attSelectedDate)}">
        <label for="corr-reason">What went wrong?</label>
        <textarea id="corr-reason" rows="3"></textarea>
        <div class="error-msg" id="corr-error"></div>
      `,
      primary: 'Submit request',
      secondary: 'Cancel',
      onPrimary: function (overlay) {
        const date = overlay.querySelector('#corr-date').value;
        const reason = overlay.querySelector('#corr-reason').value.trim();
        if (!date || reason.length < 5) {
          overlay.querySelector('#corr-error').textContent = 'Choose a date and describe the issue (5+ characters).';
          return false;
        }
        showToast('Correction submitted. Status: Pending review.');
      }
    });
  },

  // --- Fees & Virtually Signed Slip Actions ---
  viewPaymentSlip: function (indexStr) {
    const tx = feeTransactions[Number(indexStr)];
    if (!tx) return;

    showModal({
      title: 'Virtually Signed Payment Slip',
      type: 'ok',
      wide: true,
      text: `Receipt ${tx.receiptId} verified by Finance Officer & Registrar`,
      body: renderSlipHtml(tx),
      primary: 'Download slip',
      extraBtn: 'Print',
      secondary: 'Close',
      onExtra: function () {
        window.print();
      },
      onPrimary: function () {
        const slipHtml = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Payment Slip ${tx.receiptId}</title><style>body{font-family:system-ui,sans-serif;padding:24px;color:#17243A}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{padding:8px;border-bottom:1px solid #ddd;text-align:left}.slip-paper{max-width:680px;margin:auto;border:1px solid #ccc;border-radius:12px;padding:20px}.slip-header{display:flex;justify-content:space-between;border-bottom:2px dashed #ccc;padding-bottom:12px;margin-bottom:12px}.slip-seal{border:2px solid #16845B;color:#16845B;padding:4px 8px;border-radius:6px;font-weight:800;font-size:12px}.slip-meta-grid,.slip-signatures{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px}.sig-box{background:#f5f7fc;padding:10px;border-radius:8px;font-size:12px}.sig-svg{height:34px;width:140px;display:block}</style></head><body>${renderSlipHtml(tx)}</body></html>`;
        const blob = new Blob([slipHtml], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Payment-Slip-${tx.receiptId}.html`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`Downloaded Payment-Slip-${tx.receiptId}.html`);
      }
    });
  },

  payFees: function () {
    const totalFee = feeItems.reduce((sum, item) => sum + item[1], 0);
    showModal({
      title: 'Choose payment method',
      text: 'Prototype outcomes: UPI succeeds (issues signed slip), Card stays pending, Net banking fails.',
      body: `
        <label for="pay-method">Method</label>
        <select id="pay-method">
          <option>UPI</option>
          <option>Card</option>
          <option>Net banking</option>
        </select>
        <p><b>Total ₹${totalFee.toLocaleString('en-IN')}</b></p>
      `,
      primary: 'Continue',
      secondary: 'Cancel',
      onPrimary: function (overlay) {
        const method = overlay.querySelector('#pay-method').value;
        setTimeout(function () {
          showModal({
            title: 'Confirm payment',
            type: 'info',
            text: `Pay ₹${totalFee.toLocaleString('en-IN')} using ${method}?`,
            primary: 'Pay now',
            secondary: 'Cancel',
            onPrimary: function () {
              const waitDialog = showModal({
                title: 'Processing payment…',
                text: 'Please don’t close this window.'
              });
              setTimeout(function () {
                waitDialog.close();
                if (method === 'UPI') {
                  const newReceiptId = 'R-' + (2230 + feeTransactions.length);
                  feeTransactions.unshift({
                    receiptId: newReceiptId,
                    term: 'Term 2 · 2026–27',
                    date: '26 Nov 2026',
                    method: 'UPI',
                    amount: totalFee,
                    status: 'Paid',
                    items: feeItems.map(item => [...item]),
                    signers: [
                      {
                        name: 'Dr. Meera Kulkarni',
                        title: 'Chief Finance Officer',
                        sigId: 'SIG-FIN-9120',
                        time: '26 Nov 2026, Digital Stamp'
                      },
                      {
                        name: 'Prof. R. K. Verma',
                        title: 'University Registrar',
                        sigId: 'SIG-REG-4418',
                        time: '26 Nov 2026, Digital Stamp'
                      }
                    ]
                  });
                  renderApp();
                  showModal({
                    title: 'Payment successful',
                    type: 'ok',
                    text: `Receipt ${newReceiptId} is ready and digitally signed.`,
                    primary: 'View signed slip',
                    secondary: 'Close',
                    onPrimary: function () {
                      ACTIONS.viewPaymentSlip(0);
                    }
                  });
                } else {
                  const result = method === 'Card' ? alertLibrary[11] : alertLibrary[12];
                  showModal({
                    title: result[0],
                    type: result[1],
                    text: result[2],
                    primary: result[3] || 'Done',
                    secondary: result[4] || ''
                  });
                }
              }, 1400);
            }
          });
        }, 50);
      }
    });
  },

  // --- Leave Tracker & Filter Actions ---
  setLeaveScope: function (scope) {
    appState.leaveScope = scope;
    renderApp();
  },

  openLeaveForm: function () {
    const reasons = ['Medical / Health', 'Family', 'Personal', 'Academic', 'Sports / College Events', 'Other'];
    const formModal = showModal({
      title: 'Apply for leave',
      body: `
        <label for="leave-reason">Reason</label>
        <select id="leave-reason">${reasons.map(r => `<option>${r}</option>`).join('')}</select>
        <label for="leave-start">From</label>
        <input type="date" id="leave-start">
        <label for="leave-end">To</label>
        <input type="date" id="leave-end">
        <label for="leave-type">Duration</label>
        <select id="leave-type">
          <option value="f">Full day</option>
          <option value="h">Half day</option>
        </select>
        <div class="muted" id="leave-days-info" aria-live="polite" style="margin-top: 8px">
          Pick dates to see required leave days.
        </div>
        <label for="leave-notes">Short description</label>
        <textarea id="leave-notes" rows="2"></textarea>
        <div id="leave-file-wrap">
          <label for="leave-file">Medical document (JPG, PNG or PDF, max 2 MB)</label>
          <input type="file" id="leave-file" accept=".jpg,.jpeg,.png,.pdf">
          <div class="muted" id="leave-file-preview"></div>
        </div>
        <div class="error-msg" id="leave-error"></div>
      `,
      primary: 'Review & submit',
      secondary: 'Cancel',
      onPrimary: function (overlay) {
        const find = sel => overlay.querySelector(sel);
        const daysCount = calculateLeaveDays(find('#leave-start').value, find('#leave-end').value, find('#leave-type').value);

        if (daysCount === null) {
          find('#leave-error').textContent = 'Choose a valid start and end date.';
          return false;
        }
        if (daysCount > 6) {
          showModal({
            title: 'Insufficient leave balance',
            type: 'error',
            text: `You requested ${daysCount} days but have 6 left.`,
            primary: 'Edit dates'
          });
          return false;
        }
        if (find('#leave-reason').value.startsWith('Medical') && !find('#leave-file').files[0]) {
          find('#leave-error').textContent = 'Medical leave needs a supporting document.';
          return false;
        }

        const startVal = find('#leave-start').value;
        const endVal = find('#leave-end').value;
        studentLeaves.unshift({
          id: 'L-1' + (10 + studentLeaves.length),
          reason: find('#leave-reason').value,
          dates: startVal + (endVal !== startVal ? ' – ' + endVal : ''),
          dateIso: startVal,
          monthKey: startVal.slice(0, 7),
          semester: 'Sem 5',
          days: daysCount,
          status: 'Pending',
          comment: '—'
        });

        setTimeout(function () {
          showModal({
            title: 'Leave application submitted',
            type: 'ok',
            text: `${daysCount} day(s) requested. Approval won’t change your attendance automatically.`,
            primary: 'Track application',
            onPrimary: function () {
              appState.leaveScope = 'semester';
              navigateTo('leave');
            }
          });
        }, 50);
      }
    });

    const findInForm = sel => formModal.overlay.querySelector(sel);
    function updateDaysMessage() {
      const daysCount = calculateLeaveDays(findInForm('#leave-start').value, findInForm('#leave-end').value, findInForm('#leave-type').value);
      findInForm('#leave-days-info').textContent = daysCount === null
        ? 'Pick dates to see required leave days.'
        : `Required leave days: ${daysCount} (weekends and 25 Dec excluded)`;
    }

    ['#leave-start', '#leave-end', '#leave-type'].forEach(function (selector) {
      findInForm(selector).onchange = updateDaysMessage;
    });

    findInForm('#leave-file').onchange = function (event) {
      const file = event.target.files[0];
      if (!file) return;

      const validExt = /\.(jpe?g|png|pdf)$/i.test(file.name);
      if (!validExt) {
        event.target.value = '';
        findInForm('#leave-file-preview').textContent = '';
        findInForm('#leave-error').textContent = 'Unsupported format. Use JPG, PNG or PDF.';
        return;
      }
      if (file.size > 2097152) {
        event.target.value = '';
        findInForm('#leave-error').textContent = 'File exceeds 2 MB.';
        return;
      }

      findInForm('#leave-error').textContent = '';
      findInForm('#leave-file-preview').innerHTML = `Attached: ${escapeHtml(file.name)} (${Math.ceil(file.size / 1024)} KB) · <a href="#" id="remove-file">Remove</a>`;
      findInForm('#remove-file').onclick = function (clickEvent) {
        clickEvent.preventDefault();
        event.target.value = '';
        findInForm('#leave-file-preview').textContent = '';
      };
    };
  },

  viewLeaveDetails: function (leaveId) {
    const leave = studentLeaves.find(item => item.id === leaveId);
    const canCancel = leave.status === 'Pending';

    showModal({
      title: 'Application ' + leave.id,
      text: `${leave.reason} · ${leave.dates} · ${leave.days} day(s)`,
      body: `
        <p>${createBadge(leave.status)}</p>
        <p class="muted">Reviewer comment: ${escapeHtml(leave.comment)}</p>
        <div class="timeline">
          <div><b>Submitted</b></div>
          <div><b>${leave.status === 'Pending' ? 'Waiting for review' : leave.status}</b></div>
        </div>
      `,
      primary: canCancel ? 'Cancel application' : 'Close',
      secondary: canCancel ? 'Keep it' : '',
      type: 'info',
      onPrimary: function () {
        if (canCancel) {
          leave.status = 'Rejected';
          leave.comment = 'Cancelled by student';
          renderApp();
          showToast('Application cancelled');
        }
      }
    });
  },

  // --- WhatsApp-Style Announcements Group Actions ---
  filterAnnouncements: function (category) {
    appState.annFilter = category;
    renderApp();
  },

  reactAnnouncement: function (arg) {
    const [annId, kind] = arg.split('|');
    const item = groupAnnouncements.find(a => a.id === annId);
    if (!item) return;

    if (kind === 'like') {
      item.liked = !item.liked;
      item.likes += item.liked ? 1 : -1;
    } else {
      item.isNoted = !item.isNoted;
      item.noted += item.isNoted ? 1 : -1;
    }
    renderApp();
  },

  sendGroupMessage: function () {
    const inputEl = getElement('#wa-quick-msg');
    if (!inputEl) return;
    const text = inputEl.value.trim();
    if (!text) {
      showToast('Type a message first');
      return;
    }

    const profile = userProfiles[appState.role];
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    groupAnnouncements.push({
      id: 'A-' + (groupAnnouncements.length + 1),
      dateGroup: 'Today · 26 Nov 2026',
      sender: profile.name + ' (' + profile.roleLabel + ')',
      senderRole: profile.roleLabel,
      category: appState.role === 'f' ? 'Faculty' : 'Administration',
      title: appState.role === 's' ? 'Student Query / Update' : 'Campus Update',
      message: text,
      time: nowTime,
      likes: 1,
      liked: true,
      noted: 0,
      isNoted: false,
      isSelf: true
    });

    appState.annFilter = 'All';
    renderApp();
    const feedEl = getElement('#wa-feed');
    if (feedEl) feedEl.scrollTop = feedEl.scrollHeight;
    showToast('Message sent to group');
  },

  openOfficialAnnouncementModal: function () {
    showModal({
      title: 'Post official announcement',
      body: `
        <label for="ann-cat">Category</label>
        <select id="ann-cat">
          <option>Administration</option>
          <option>Faculty</option>
          <option>Events</option>
          <option>Urgent</option>
        </select>
        ${createField('ann-title', 'Title')}
        <label for="ann-body">Message</label>
        <textarea id="ann-body" rows="4"></textarea>
        <div class="error-msg" id="auth-error"></div>
      `,
      primary: 'Post to group',
      secondary: 'Cancel',
      onPrimary: function () {
        const title = getInputValue('ann-title').trim();
        const body = getInputValue('ann-body').trim();
        const cat = getInputValue('ann-cat');
        if (!title || !body) {
          showInlineError('Add a title and a message.');
          return false;
        }
        const profile = userProfiles[appState.role];
        const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        groupAnnouncements.push({
          id: 'A-' + (groupAnnouncements.length + 1),
          dateGroup: 'Today · 26 Nov 2026',
          sender: profile.name,
          senderRole: profile.roleLabel,
          category: cat,
          title: title,
          message: body,
          time: nowTime,
          likes: 0,
          liked: false,
          noted: 0,
          isNoted: false,
          isSelf: true
        });
        renderApp();
        showToast('Announcement posted to group');
      }
    });
  },

  // --- Events, Docs, Projects & Helpdesk ---
  toggleEventReg: function (index) {
    const eventItem = campusEvents[index];
    if (eventItem[3]) {
      showModal({
        title: 'Cancel registration?',
        type: 'warn',
        text: 'Your seat will be released.',
        primary: 'Cancel registration',
        secondary: 'Keep seat',
        onPrimary: function () {
          eventItem[3] = 0;
          renderApp();
          showToast('Registration cancelled');
        }
      });
    } else {
      eventItem[3] = 1;
      renderApp();
      showToast('Registered for ' + eventItem[0]);
    }
  },

  previewDocument: function (index) {
    showModal({
      title: studentDocuments[index],
      text: 'Preview',
      body: '<div class="card muted" style="height: 160px; display: grid; place-items: center">Document preview (prototype)</div>',
      primary: 'Close'
    });
  },

  deleteDocument: function (index) {
    showModal({
      title: 'Delete document?',
      type: 'error',
      danger: true,
      text: `This permanently removes ${studentDocuments[index]}.`,
      primary: 'Delete',
      secondary: 'Cancel',
      onPrimary: function () {
        studentDocuments.splice(index, 1);
        renderApp();
        showToast('Document deleted');
      }
    });
  },

  viewProjectDetails: function (index) {
    const project = studentProjects[index];
    showModal({
      title: project[0],
      text: project[1],
      body: `<p>${project[2]}</p>`,
      primary: 'Close'
    });
  },

  submitTicket: function () {
    const subject = getElement('#help-subject').value.trim();
    if (!subject) {
      getElement('#help-error').textContent = 'Enter a subject.';
      getElement('#help-subject').focus();
      return;
    }
    showModal({
      title: 'Support request submitted',
      type: 'ok',
      text: 'Ticket H-310 created. Expect a reply within a day.',
      primary: 'Done'
    });
  },

  // --- Faculty Actions ---
  toggleStudentPresent: function (index) {
    classRoster[index].present = !classRoster[index].present;
    renderApp();
  },

  submitAttendance: function () {
    const absentNames = classRoster.filter(s => !s.present).map(s => s.name);
    const presentCount = classRoster.length - absentNames.length;
    const summaryText = `${presentCount} present, ${absentNames.length} absent${absentNames.length ? ': ' + absentNames.join(', ') : ''}.`;

    showModal({
      title: 'Submit attendance?',
      type: 'info',
      text: summaryText,
      primary: 'Submit',
      secondary: 'Keep editing',
      onPrimary: function () {
        showToast('Attendance submitted');
      }
    });
  },

  decideLeave: function (arg) {
    const [index, newStatus] = arg.split('|');
    const isApproved = newStatus === 'Approved';
    showModal({
      title: `${isApproved ? 'Approve' : 'Reject'} this request?`,
      type: isApproved ? 'info' : 'warn',
      text: 'The student will be notified. Approval does not mark them present.',
      primary: isApproved ? 'Approve' : 'Reject',
      secondary: 'Cancel',
      onPrimary: function () {
        facultyLeaveRequests[index].status = newStatus;
        renderApp();
        showToast('Request ' + newStatus.toLowerCase());
      }
    });
  },

  createAssignment: function () {
    showModal({
      title: 'Create assignment',
      body: createField('asg-title', 'Assignment title') + createField('asg-subject', 'Course / subject') + createField('asg-due', 'Deadline', 'date') + '<div class="error-msg" id="auth-error"></div>',
      primary: 'Publish',
      secondary: 'Cancel',
      onPrimary: function () {
        const title = getInputValue('asg-title').trim();
        const subject = getInputValue('asg-subject').trim();
        const due = getInputValue('asg-due');
        if (!title || !subject || !due) {
          showInlineError('Enter a title, course, and deadline.');
          return false;
        }
        facultyAssignments.unshift({ title: title, subject: subject, due: due, submissions: 0, graded: 0 });
        renderApp();
        showToast('Assignment published');
      }
    });
  },

  gradeAssignment: function (index) {
    const assignment = facultyAssignments[index];
    if (!assignment.submissions) {
      showToast('No submissions to grade yet');
      return;
    }
    showModal({
      title: 'Grade ' + assignment.title,
      text: assignment.submissions + ' submissions',
      body: createField('grade-marks', 'Marks for all pending (0–100)', 'number') + '<div class="error-msg" id="auth-error"></div>',
      primary: 'Save grades',
      secondary: 'Cancel',
      onPrimary: function () {
        const raw = getInputValue('grade-marks');
        const marks = Number(raw);
        if (raw === '' || marks < 0 || marks > 100) {
          showInlineError('Enter marks from 0 to 100.');
          return false;
        }
        assignment.graded = assignment.submissions;
        renderApp();
        showToast('Grades saved');
      }
    });
  },

  // --- Admin Actions ---
  openStudentForm: function (indexStr) {
    const index = Number(indexStr);
    const student = students[index] || {
      id: 'S' + (2400 + students.length),
      name: '',
      dept: 'CSE',
      att: 80,
      status: 'Active'
    };

    const deptOptions = ['CSE', 'ECE', 'MBA', 'BBA']
      .map(d => `<option ${d === student.dept ? 'selected' : ''}>${d}</option>`)
      .join('');

    showModal({
      title: index < 0 ? 'Add student' : 'Edit ' + student.id,
      body: `
        <label for="stu-name">Full name</label>
        <input id="stu-name" value="${escapeHtml(student.name)}">
        <label for="stu-dept">Department</label>
        <select id="stu-dept">${deptOptions}</select>
        <div class="error-msg" id="stu-error"></div>
      `,
      primary: 'Save changes',
      secondary: 'Cancel',
      onPrimary: function (overlay) {
        const name = overlay.querySelector('#stu-name').value.trim();
        if (name.length < 2) {
          overlay.querySelector('#stu-error').textContent = 'Enter the student’s full name.';
          return false;
        }
        student.name = name;
        student.dept = overlay.querySelector('#stu-dept').value;
        if (index < 0) {
          students.push(student);
        }
        auditLogs.unshift(['now', 'Admin', (index < 0 ? 'Added ' : 'Edited ') + 'student ' + student.id]);
        renderApp();
        showToast('Changes saved');
      }
    });
  },

  paginateStudents: function (delta) {
    appState.studentPage += Number(delta);
    renderApp();
  },

  reconcileBatch: function (index) {
    feeReconciliation[index][2] = true;
    auditLogs.unshift(['now', 'Admin', 'Reconciled ' + feeReconciliation[index][0]]);
    renderApp();
    showToast('Batch matched');
  },

  reviewDispute: function () {
    showModal({
      title: 'Payment dispute D-14',
      type: 'warn',
      text: 'Aarav Shah reports a double debit of ₹53,000.',
      primary: 'Approve refund',
      secondary: 'Reject',
      onPrimary: function () {
        auditLogs.unshift(['now', 'Admin', 'Approved refund D-14']);
        showToast('Refund approved');
      },
      onSecondary: function () {
        showToast('Dispute rejected');
      }
    });
  },

  createAdminEvent: function () {
    showModal({
      title: 'Create event',
      body: createField('evt-name', 'Event name') + createField('evt-date', 'Date', 'date') + createField('evt-venue', 'Venue') + '<div class="error-msg" id="auth-error"></div>',
      primary: 'Save draft',
      secondary: 'Cancel',
      onPrimary: function () {
        const name = getInputValue('evt-name').trim();
        const date = getInputValue('evt-date');
        if (!name || !date) {
          showInlineError('Enter a name and date.');
          return false;
        }
        adminEvents.push({
          name: name,
          date: date,
          venue: getInputValue('evt-venue') || 'TBA',
          published: false
        });
        renderApp();
        showToast('Draft saved');
      }
    });
  },

  publishEvent: function (index) {
    adminEvents[index].published = true;
    auditLogs.unshift(['now', 'Admin', 'Published event ' + adminEvents[index].name]);
    renderApp();
    showToast('Event published');
  },

  createTimetableEntry: function () {
    const dayOptions = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(d => `<option>${d}</option>`).join('');
    showModal({
      title: 'Create timetable entry',
      body: `<label for="tt-day">Day</label><select id="tt-day">${dayOptions}</select>`
        + createField('tt-time', 'Time', 'time')
        + createField('tt-class', 'Class')
        + createField('tt-room', 'Room')
        + '<div class="error-msg" id="auth-error"></div>',
      primary: 'Save entry',
      secondary: 'Cancel',
      onPrimary: function () {
        const entry = [
          getInputValue('tt-day'),
          getInputValue('tt-time'),
          getInputValue('tt-class').trim(),
          getInputValue('tt-room').trim()
        ];
        if (entry.some(val => !val)) {
          showInlineError('Fill in every field.');
          return false;
        }
        const roomTaken = timetableEntries.some(x => x[0] === entry[0] && x[1] === entry[1] && x[3] === entry[3]);
        if (roomTaken) {
          showInlineError('That room is already booked at this time.');
          return false;
        }
        timetableEntries.push(entry);
        auditLogs.unshift(['now', 'Admin', 'Added timetable entry ' + entry[2]]);
        renderApp();
        showToast('Timetable updated');
      }
    });
  }
};

/* --------------------------------------------------------------------------
   10. GLOBAL EVENT LISTENERS & APP STARTUP
   -------------------------------------------------------------------------- */

document.addEventListener('input', function (event) {
  if (event.target.id === 'student-search') {
    appState.studentSearch = event.target.value;
    appState.studentPage = 1;
    const cursorPos = event.target.selectionStart;
    renderApp();
    const searchInput = getElement('#student-search');
    searchInput.focus();
    searchInput.setSelectionRange(cursorPos, cursorPos);
  }
});

document.addEventListener('change', function (event) {
  if (event.target.id === 'student-sort') {
    appState.studentSort = event.target.value;
    renderApp();
  }
  if (event.target.id === 'leave-month-select') {
    appState.leaveMonth = event.target.value;
    renderApp();
  }
});

// Send group message or campus search on Enter key
document.addEventListener('keydown', function (event) {
  if (event.key === 'Enter' && event.target && event.target.id === 'wa-quick-msg') {
    event.preventDefault();
    ACTIONS.sendGroupMessage();
  }
  if (event.key === 'Enter' && event.target && event.target.id === 'campus-search') {
    const query = event.target.value.trim().toLowerCase();
    if (!query) return;
    const match = NAV_MENUS[appState.role].find(([key, label]) =>
      label.toLowerCase().includes(query) || key.toLowerCase() === query
    );
    if (match) {
      navigateTo(match[0]);
      event.target.value = '';
    } else {
      showToast('No module matches “' + event.target.value.trim() + '”');
    }
  }
  if (event.key === 'Escape' && appState.profileMenuOpen) {
    appState.profileMenuOpen = false;
    renderProfileCorner();
  }
});

// Pinned corner profile button toggle & click-outside close
getElement('#profile-trigger').onclick = function (event) {
  event.stopPropagation();
  appState.profileMenuOpen = !appState.profileMenuOpen;
  renderProfileCorner();
};

document.addEventListener('click', function (event) {
  const corner = getElement('#profile-corner');
  if (appState.profileMenuOpen && corner && !corner.contains(event.target)) {
    appState.profileMenuOpen = false;
    renderProfileCorner();
  }
});

getElement('#role-select').onchange = function (event) {
  appState.role = event.target.value;
  appState.page = 'dash';
  renderApp();
};

getElement('#alerts-btn').onclick = function () {
  const unread = notifications.filter(Boolean);
  showModal({
    title: 'Notifications',
    type: 'info',
    text: unread.length ? unread.length + ' new' : 'You’re all caught up',
    body: unread.length
      ? unread.map(function (notification) { return '<p>' + escapeHtml(notification) + '</p>'; }).join('')
      : '<p class="muted">There are no unread notifications.</p>',
    primary: unread.length ? 'Mark all read' : 'Done',
    secondary: 'Close',
    onPrimary: function () {
      if (unread.length) {
        notifications = [];
        appState.notificationsRead = true;
        showToast('All notifications marked as read');
      }
    }
  });
};

getElement('#menu-btn').onclick = function () {
  const sidebar = getElement('#sidebar');
  setMobileSidebarOpen(!sidebar.classList.contains('open'));
};

getElement('#sidebar-backdrop').onclick = function () {
  // Closing the drawer preserves the underlying route and scroll position.
  setMobileSidebarOpen(false);
};

function updateNetworkStatus() {
  getElement('#offline-banner').style.display = navigator.onLine ? 'none' : 'block';
}
window.addEventListener('online', updateNetworkStatus);
window.addEventListener('offline', updateNetworkStatus);
updateNetworkStatus();

// Start the app on the Login screen
renderApp();

// Cycle the two campus photos on the mobile dashboard every five seconds.
window.setInterval(function () {
  if (appState.authScreen || appState.role !== 's' || appState.page !== 'dash' || !window.matchMedia('(max-width: 800px)').matches) return;
  appState.mobSlide = (appState.mobSlide + 1) % 2;
  renderApp();
}, 5000);
