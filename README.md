# Bug Reporter

A bug reporting tool where users can submit reports and admins can review, triage, and resolve them.

---

## Setup

```bash
npm install
npm run dev
```

Server runs on `http://localhost:4000`, client on `http://localhost:5173`.

That's it. The database is created automatically on first run — no migrations, no config.

---

## Test accounts

| Email | What you get |
|-------|------|
| `admin@example.com` | Admin — full dashboard, triage, status management |
| `blocked@example.com` | Blocked — sees an error message explaining why |
| anything else | Regular user — can submit reports and view their own |

No password needed. Login persists across refreshes — you stay logged in until you click Logout.

---

## Where I focused

I put most of my energy into the admin dashboard. It's probably the most important page in this kind of product — the people triaging reports are using it all day, so the experience needs to be fast, clear, and frictionless. A clunky dashboard means reports pile up and things fall through the cracks.

That meant thinking carefully about every interaction: how status changes work, what happens when you delete something by mistake, how the table behaves on mobile, what information actually needs to be visible at a glance vs. hidden until you need it. There's still a lot more I'd add — filtering, bulk actions, notifications — but I wanted what's there to feel genuinely polished rather than just functional.

---

## What's built

**Login**
- Email check against `/api/check-status` — blocked, allowed, or admin
- Blocked users see the reason they're blocked
- Auth saved to localStorage — stays logged in across refreshes, clears on Logout

**Report form**
- 4-step wizard — breaks a complex form into manageable pieces
- Issue type, markdown editors with live preview, file upload (PNG, JPG, PDF, max 5MB)
- Validates per step — errors only appear after you try to move forward
- Email is pulled from login — no need to type it again at the end

**My Reports**
- All your submitted reports, fetched server-side by email
- Click to expand full details and attachment

**Admin dashboard**
- Stats row — total, new, approved, resolved, critical, high, untriaged
- Status column is a live dropdown per row: New / Approved / Not Approved / Resolved — always reversible
- Severity triage (Critical / High / Medium / Low) — admin-only, reporters never see it
- Delete with a 5-second undo toast — disappears immediately, one click to bring it back
- Click any row to expand the full write-up, attachments open full-screen
- Block/unblock users directly from the report detail panel — blocked users can't log in
- Blocked Users tab shows all blocked accounts with reason and one-click unblock

**Storage**
- SQLite at `server/data/bugreporter.db`, created on first run
- Reports, statuses, and uploaded files all survive restarts

---

## Performance fix

**The problem**

The original `validateField` in `ReportPage.tsx` ran on every keystroke. It created 10,000 array items and looped 100 times doing sort, filter, and map. Typing in the form felt frozen — around 300–500ms of lag per key.

```js
// original — runs on every keystroke
const largeArray = Array.from({ length: 10000 }, (_, i) => `item-${i}-${value}`);
for (let i = 0; i < 100; i++) {
  largeArray.sort(() => Math.random() - 0.5);
  largeArray.filter(item => item.includes(value.slice(0, 3)));
  largeArray.map(item => item.toUpperCase().toLowerCase());
}
```

**How I found it**

Typed in the description field — UI was clearly lagging. Chrome DevTools → Performance tab → recorded while typing → `validateField` was blocking the main thread for ~400ms per keypress.

**The fix**

```js
function validate(value: string, min = 10): string {
  if (!value.trim()) return 'This field is required';
  if (value.trim().length < min) return `Must be at least ${min} characters`;
  return '';
}
```

**Before:** ~400ms per keystroke. **After:** under 1ms. Typing feels instant.

---

## Stats page approach

> Full details in `STATS.md`

The idea is a read-only page (admin-only) that gives a quick visual overview of what's happening across all reports.

## Next steps

1. **Talk to users first**
Before anything else — sit with a few people who actually submit reports, watch them use the form, and ask what's missing or confusing. The most valuable features come from that conversation, not from guessing.

2. **Real authentication**
Right now anyone can type `admin@example.com` and get in. Real auth means hashed passwords, JWT tokens, and proper session handling. Fine for a demo, not for anything public.

3. **Rate limiting**
Nothing prevents someone from submitting hundreds of reports in a loop. `express-rate-limit` fixes that in one line.

4. **SQLite → PostgreSQL**
SQLite is great here — zero config, works out of the box. For production with multiple concurrent users, PostgreSQL handles that better and is easier to operate long-term.

---

## Bonus

**Responsive design**

The app works on mobile — not just "not broken", but actually usable.

- Nav wraps cleanly on small screens. On very small phones the email hides so the logout button doesn't get squeezed.
- The wizard is single-column so it stacks naturally, with padding and font sizes adjusted for smaller screens.
- Progress bar shows just numbers on tiny screens — the step labels are hidden.
- The admin table fully converts to cards on mobile. Each row becomes its own labeled card.

**BugReport logo**

Simple wordmark, blue-to-cyan gradient. The goal was for it to feel like a real product — not a side project. It sits in the nav on every page, so it needed to look clean at any size without pulling attention away from the content.
