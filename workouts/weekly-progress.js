// workouts/weekly-progress.js
// ─── Weekly workout count, shared by every variant ───────────────────────────
// One count covers all workouts, whichever variant they came from. It lives in
// the cross-domain store because each variant has its own subdomain, and
// localStorage alone isn't visible from one subdomain to the next.
//
// Stored shape: { "2026-W24": 3 }, keyed by the ISO week. Only the current week
// is kept, so the cookie stays small.
// The schedule's own key (riderStrength.completed) is separate.
import { readValue, writeValue } from "../cross-domain-store.js";

const KEY = "setgo.weeklyCount";

// Counts used to be stored per variant, in localStorage only.
const LEGACY_KEYS = [
  "run.weeklyCount",
  "paul.weeklyCount",
  "equestrian.weeklyCount",
  "functional.weeklyCount",
];

/**
 * Returns the ISO week key for the current Monday, e.g. "2026-W24".
 */
export function getCurrentWeekKey() {
  const now = new Date();
  const day = now.getDay(); // 0 = Sunday, 1 = Monday, …
  const daysToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + daysToMonday);
  monday.setHours(0, 0, 0, 0);

  // ISO week year is determined by the Thursday of the week (Monday + 3 days)
  const thursday = new Date(monday);
  thursday.setDate(monday.getDate() + 3);
  const year = thursday.getFullYear();

  // First day of the ISO year is the Monday of the week that contains Jan 4
  const jan4 = new Date(year, 0, 4);
  const jan4Day = jan4.getDay() || 7; // Make Sunday = 7
  const isoYearStart = new Date(jan4);
  isoYearStart.setDate(jan4.getDate() - (jan4Day - 1)); // Back to Monday

  const weekNum =
    Math.round((monday - isoYearStart) / (7 * 24 * 60 * 60 * 1000)) + 1;
  return `${year}-W${String(weekNum).padStart(2, "0")}`;
}

function parseCounts(raw) {
  try {
    const parsed = JSON.parse(raw || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

function countFor(counts, week) {
  const n = counts[week];
  return Number.isInteger(n) && n > 0 ? n : 0;
}

// Take this week's old per-variant counts out of localStorage and return their
// total. Removing them means they can only be added to the shared count once.
function takeLegacyCounts(week) {
  let total = 0;
  for (const key of LEGACY_KEYS) {
    try {
      const counts = parseCounts(localStorage.getItem(key));
      const n = countFor(counts, week);
      if (n === 0) continue;
      delete counts[week];
      localStorage.setItem(key, JSON.stringify(counts));
      total += n;
    } catch {
      // localStorage unavailable — nothing to carry over.
    }
  }
  return total;
}

export function loadWeeklyCount() {
  const week = getCurrentWeekKey();
  const shared = countFor(parseCounts(readValue(KEY)), week);
  const legacy = takeLegacyCounts(week);
  if (legacy > 0) saveWeeklyCount(shared + legacy);
  return shared + legacy;
}

export function saveWeeklyCount(count) {
  writeValue(KEY, JSON.stringify({ [getCurrentWeekKey()]: Math.max(0, count) }));
}
