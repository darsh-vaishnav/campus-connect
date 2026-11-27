# Campus Connect — Simple Tech Stack & Code Guide

## What Tech Stack Was Used?

This application uses **only 3 core web technologies** — no frameworks, no libraries, no Node.js, and no database server:

1. **HTML5** (`index.html`) — Defines the page structure (sidebar, top bar, pinned corner profile widget, content area, offline banner, and toast area).
2. **CSS3** (`index.css`) — Shared Linear-inspired dark theme and responsive desktop/mobile layout, including the attendance calendar, announcements, and printable payment slip.
3. **Plain JavaScript / JS** (`index.js`) — Handles login, role-specific navigation, dashboard actions, academic results, interactive calendar routines, leave tracking, fee slips, and announcements.

---

## Files in This Folder

| File | Purpose |
| :--- | :--- |
| `index.html` | Main Vercel entry point (links to `index.css` and `index.js`). |
| `index.css` | Clean, readable CSS3 stylesheet. |
| `index.js` | Clean, readable JavaScript logic with all working features. |
| `campus-connect-app.html` | Alternate app entry point using the same shared CSS and JavaScript files. |

---

## Key Features Included

1. **Attendance Calendar & Routine:** Missed and present days use red and green fills. Clicking a date opens that day's routine in a popup.
2. **Academic Results:** Semester results, weekly tests, and a chronological history beginning at the student's college start date.
3. **Fees & Virtually Signed Slip:** Paid transactions include a **Signed slip** button showing an official receipt virtually signed by assigned authority members (with Print & Download options).
4. **Leave Tracker & Filters:** Filter leave history and totals by **Entire month**, **Entire semester**, or **Overall college time**, plus track monthly leaves taken.
5. **Announcements Group (WhatsApp-style):** Live college updates group with date dividers, category filters, `👍` / `✓ Noted` reactions, and a message box.
