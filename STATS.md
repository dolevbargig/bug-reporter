# Stats Page — Approach

A read-only page (admin-only) giving a quick visual overview of what's happening across all reports.

---

## Metrics I'd show

**Volume over time**
A line chart of submissions per day/week. Useful for spotting spikes — if reports suddenly jump, something probably broke in the product.

**Status funnel**
New → Approved → Resolved. Shows how many reports are stuck waiting and how fast things are actually moving through the pipeline.

**Breakdown by issue type**
Bugs vs Feature Requests vs Improvements etc. Tells you where most of the pain is coming from.

**Average time to resolve**
A single number — from `createdAt` to when status becomes Resolved. If it's going up, the team is falling behind.

**Severity distribution**
How many Critical vs High vs Medium vs Low once triage data builds up. Useful for prioritizing the backlog.

---

## Charting library

I'd use **Recharts**. It's React-native (no wrapper needed), has solid TypeScript support, and is straightforward to set up. Chart.js is more powerful but heavier and needs a wrapper — overkill for this use case.

```bash
npm install recharts
```

---

## Implementation

1. Add a `GET /api/stats` endpoint that aggregates everything server-side — counts by status, by type, average resolution time, submissions per day for the last 30 days.
2. Create a `StatsPage` component that fetches from that endpoint and renders the charts.
3. Add a `/stats` route behind `RequireAdmin`.

Aggregating on the server matters as soon as the report count grows past a few hundred — doing it client-side means fetching all reports every time, which doesn't scale.
