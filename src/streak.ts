// Date + Bangla formatting helpers, and the streak calculation.
// The streak algorithm matches the reference app exactly:
// current streak = the unbroken run of marked days touching today — or
// yesterday while today is still pending. The run extends in both
// directions, so marking a contiguous future day grows it too, while a
// future run separated by a gap only counts toward the best streak.
// Best streak = the longest unbroken run anywhere on the calendar.

const BENGALI_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function bn(value: number | string): string {
  return String(value).replace(/[0-9]/g, (digit) => BENGALI_DIGITS[Number(digit)] ?? digit);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" for a calendar day (month is 0-based). */
export function dateString(year: number, month: number, day: number): string {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

/** The user's local calendar day as "YYYY-MM-DD". */
export function localToday(): string {
  const now = new Date();
  return dateString(now.getFullYear(), now.getMonth(), now.getDate());
}

const WEEKDAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
export const WEEKDAYS_SHORT = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];
const MONTHS = [
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
];

function asLocalDate(date: string): Date {
  return new Date(`${date}T00:00:00`);
}

/** "বৃহস্পতিবার, ১০ ডিসেম্বর" */
export function longDateLabel(date: string): string {
  const d = asLocalDate(date);
  return `${WEEKDAYS[d.getDay()] ?? ""}, ${bn(d.getDate())} ${MONTHS[d.getMonth()] ?? ""}`;
}

/** "১০ ডিসেম্বর ২০২৬" */
export function fullDateLabel(date: string): string {
  const d = asLocalDate(date);
  return `${bn(d.getDate())} ${MONTHS[d.getMonth()] ?? ""} ${bn(d.getFullYear())}`;
}

/** "ডিসেম্বর ২০২৬" (month is 0-based) */
export function monthLabel(year: number, month: number): string {
  return `${MONTHS[month] ?? ""} ${bn(year)}`;
}

export function weekdayShort(date: string): string {
  return WEEKDAYS_SHORT[asLocalDate(date).getDay()] ?? "";
}

export function dayOfMonth(date: string): string {
  return bn(asLocalDate(date).getDate());
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Milliseconds for a "YYYY-MM-DD" day, in UTC so arithmetic never hits DST. */
function dayMs(date: string): number {
  const [y = 1970, m = 1, d = 1] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function dateOf(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export interface Milestone {
  days: number;
  label: string;
}

export const MILESTONES: Milestone[] = [
  { days: 7, label: "এক সপ্তাহের streak" },
  { days: 30, label: "এক মাসের streak" },
  { days: 100, label: "শত দিনের streak" },
];

export interface MilestoneInfo {
  /** Highest milestone already earned, or null below 7 days. */
  earned: Milestone | null;
  /** Next milestone to reach, or null when all are earned. */
  next: Milestone | null;
  /** Days left to the next milestone (0 when all are earned). */
  daysToNext: number;
  /** Progress from the previous milestone to the next, 0..1. */
  progress: number;
  /** True only when today is marked and the streak exactly hits a milestone. */
  justHit: boolean;
}

export function milestoneInfo(currentStreak: number, todayMarked: boolean): MilestoneInfo {
  let earned: Milestone | null = null;
  let next: Milestone | null = null;
  for (const m of MILESTONES) {
    if (currentStreak >= m.days) earned = m;
    else if (next === null) next = m;
  }
  const prevDays = earned?.days ?? 0;
  const daysToNext = next === null ? 0 : next.days - currentStreak;
  const progress =
    next === null
      ? 1
      : Math.min(1, Math.max(0, (currentStreak - prevDays) / (next.days - prevDays)));
  const justHit =
    todayMarked && MILESTONES.some((m) => m.days === currentStreak);
  return { earned, next, daysToNext, progress, justHit };
}

export interface StreakState {
  today: string;
  yesterday: string;
  todayMarked: boolean;
  yesterdayMarked: boolean;
  currentStreak: number;
  bestStreak: number;
  totalDays: number;
  markedDates: string[];
  last7: { date: string; marked: boolean }[];
}

export function computeState(marked: ReadonlySet<string>, today: string): StreakState {
  const rows = [...marked].sort();
  const yesterday = dateOf(dayMs(today) - DAY_MS);

  let currentStreak = 0;
  const anchor = marked.has(today)
    ? dayMs(today)
    : marked.has(yesterday)
      ? dayMs(yesterday)
      : null;
  if (anchor !== null) {
    let start = anchor;
    while (marked.has(dateOf(start - DAY_MS))) start -= DAY_MS;
    let end = anchor;
    while (marked.has(dateOf(end + DAY_MS))) end += DAY_MS;
    currentStreak = (end - start) / DAY_MS + 1;
  }

  let bestStreak = 0;
  let run = 0;
  let previous: number | null = null;
  for (const date of rows) {
    const ms = dayMs(date);
    run = previous !== null && ms - previous === DAY_MS ? run + 1 : 1;
    if (run > bestStreak) bestStreak = run;
    previous = ms;
  }

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const date = dateOf(dayMs(today) - (6 - i) * DAY_MS);
    return { date, marked: marked.has(date) };
  });

  return {
    today,
    yesterday,
    todayMarked: marked.has(today),
    yesterdayMarked: marked.has(yesterday),
    currentStreak,
    bestStreak,
    totalDays: rows.length,
    markedDates: rows,
    last7,
  };
}
