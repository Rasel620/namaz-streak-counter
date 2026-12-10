import { useEffect, useMemo, useState } from "react";
import {
  WEEKDAYS_SHORT,
  bn,
  computeState,
  dateString,
  fullDateLabel,
  localToday,
  longDateLabel,
  milestoneInfo,
  monthLabel,
} from "./streak";
import { hadithForDate } from "./hadith";

const STORAGE_KEY = "namaz-streak-counter:markedDates";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function loadMarked(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((d): d is string => typeof d === "string" && DATE_RE.test(d)));
  } catch {
    return new Set();
  }
}

function Crescent() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" className="text-[var(--gold)]">
      <path
        fill="currentColor"
        d="M20.6 15.2A9.5 9.5 0 1 1 8.8 3.4a7.6 7.6 0 1 0 11.8 11.8Z"
      />
    </svg>
  );
}

function Check() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path
        d="M4.5 12.5 9.5 17.5 19.5 6.5"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Star({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12 2.5 14.9 8.8 21.5 9.7 16.7 14.4 18 21 12 17.7 6 21 7.3 14.4 2.5 9.7 9.1 8.8 12 2.5Z" />
    </svg>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path
        d={direction === "left" ? "M14.5 5 8 12l6.5 7" : "M9.5 5 16 12l-6.5 7"}
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function App() {
  const today = localToday();
  const [marked, setMarked] = useState<Set<string>>(() => loadMarked());
  const [view, setView] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...marked].sort()));
  }, [marked]);

  const data = useMemo(() => computeState(marked, today), [marked, today]);
  const milestone = useMemo(
    () => milestoneInfo(data.currentStreak, data.todayMarked),
    [data.currentStreak, data.todayMarked],
  );
  const hadith = useMemo(() => hadithForDate(today), [today]);

  const setDay = (date: string, isMarked: boolean) => {
    setMarked((prev) => {
      const next = new Set(prev);
      if (isMarked) next.add(date);
      else next.delete(date);
      return next;
    });
  };

  const moveMonth = (delta: number) =>
    setView(({ year, month }) => {
      const next = new Date(year, month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  const isCurrentMonth =
    view.year === new Date().getFullYear() && view.month === new Date().getMonth();

  // Calendar cells: leading blanks so the 1st lands under its weekday.
  const firstWeekday = new Date(view.year, view.month, 1).getDay();
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) =>
      dateString(view.year, view.month, i + 1),
    ),
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <main className="mx-auto flex w-full max-w-md flex-col items-center gap-5 px-5 pt-6 pb-10">
        <p className="text-sm text-[var(--dim)]">আজ · {longDateLabel(today)}</p>

        {/* Arched panel: the streak itself */}
        <section
          aria-label="Current streak"
          className="w-full rounded-t-[11rem] rounded-b-[2rem] bg-[var(--panel)] px-6 pt-10 pb-7 text-center text-[var(--panel-text)] shadow-lg"
        >
          <div className="flex justify-center">
            <Crescent />
          </div>
          <p className="mt-2 text-sm text-[var(--panel-dim)]">Current streak</p>
          <div className="mx-auto mt-3 flex size-44 flex-col items-center justify-center rounded-full border-2 border-[var(--gold)]">
            <span className="text-7xl leading-none font-bold tabular-nums">
              {bn(data.currentStreak)}
            </span>
            <span className="mt-1 text-base text-[var(--panel-dim)]">দিন</span>
          </div>

          {/* Earned milestone badge */}
          {milestone.earned ? (
            <div className="mt-3 flex justify-center">
              <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--gold)] px-4 py-2 text-sm font-bold text-[var(--gold-soft)]">
                <Star /> {milestone.earned.label}
              </span>
            </div>
          ) : null}

          {/* Progress to the next milestone */}
          {milestone.next ? (
            <div className="mx-auto mt-4 max-w-60">
              <p className="text-center text-sm text-[var(--panel-dim)]">
                {bn(milestone.next.days)} দিনের milestone-এ আর{" "}
                {bn(milestone.daysToNext)} দিন বাকি
              </p>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-white/20"
                role="progressbar"
                aria-valuenow={Math.round(milestone.progress * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="পরের milestone-এর অগ্রগতি"
              >
                <div
                  className="h-full rounded-full bg-[var(--gold)]"
                  style={{ width: `${Math.round(milestone.progress * 100)}%` }}
                />
              </div>
            </div>
          ) : null}
        </section>

        {/* Milestone celebration — only when today was marked and the streak just hit 7 / 30 / 100 */}
        {milestone.justHit && milestone.earned ? (
          <div
            key={data.currentStreak}
            className="celebrate-pop w-full rounded-3xl border-2 border-[var(--gold)] bg-[var(--gold-soft)]/25 px-6 py-5 text-center"
            role="status"
          >
            <div className="flex justify-center text-[var(--gold)]">
              <Star size={28} />
            </div>
            <p className="mt-1 text-xl font-bold">
              মাশাআল্লাহ! {bn(milestone.earned.days)} দিনের streak!
            </p>
            <p className="mt-1 text-base text-[var(--dim)]">
              {milestone.earned.label} পূর্ণ হলো — এভাবেই চালিয়ে যান
            </p>
          </div>
        ) : null}

        <p className="text-base text-[var(--dim)]">
          Best streak{" "}
          <span className="text-xl font-bold text-[var(--text)]">
            {bn(data.bestStreak)} দিন
          </span>
        </p>

        {/* Today — one big toggle switch */}
        <button
          type="button"
          role="switch"
          aria-checked={data.todayMarked}
          aria-label="আজ ৫ ওয়াক্ত পড়েছি"
          onClick={() => setDay(data.today, !data.todayMarked)}
          className="flex min-h-16 w-full items-center justify-between gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
        >
          <span className="text-left">
            <span className="block text-lg font-bold leading-7">
              আজ ৫ ওয়াক্ত পড়েছি
            </span>
            <span
              className={`block text-sm leading-5 ${
                data.todayMarked
                  ? "font-bold text-[#16a34a]"
                  : "text-[var(--dim)]"
              }`}
            >
              {data.todayMarked ? "হ্যাঁ, আজ পড়েছি" : "এখনো হয়নি"}
            </span>
          </span>
          <span
            aria-hidden="true"
            className={`flex h-12 w-[88px] shrink-0 items-center rounded-full p-1 transition-colors duration-300 ${
              data.todayMarked ? "bg-[#22c55e]" : "bg-[var(--toggle-off)]"
            }`}
          >
            <span
              className={`block size-10 rounded-full bg-white shadow-md transition-transform duration-300 ease-in-out ${
                data.todayMarked ? "translate-x-10" : "translate-x-0"
              }`}
            />
          </span>
        </button>

        {/* Today's hadith — rotates daily, gold highlight once today is marked */}
        <section
          aria-label="আজকের হাদিস"
          className={`w-full rounded-3xl border bg-[var(--surface)] px-5 py-4 ${
            data.todayMarked
              ? "border-[var(--gold)] ring-1 ring-[var(--gold)]"
              : "border-[var(--border)]"
          }`}
        >
          <h2 className="text-base font-bold">আজকের হাদিস</h2>
          <p className="mt-2 text-base leading-7">{hadith.text}</p>
          <p className="mt-3 text-sm text-[var(--dim)]">— {hadith.source}</p>
        </section>

        {/* Calendar: tap any day to change it */}
        <section aria-label="ক্যালেন্ডার" className="w-full">
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="আগের মাস"
              onClick={() => moveMonth(-1)}
              className="flex size-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]"
            >
              <Chevron direction="left" />
            </button>
            <h2 className="text-lg font-bold">{monthLabel(view.year, view.month)}</h2>
            <button
              type="button"
              aria-label="পরের মাস"
              onClick={() => moveMonth(1)}
              className="flex size-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]"
            >
              <Chevron direction="right" />
            </button>
          </div>

          {!isCurrentMonth ? (
            <div className="mt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setView({ year: now.getFullYear(), month: now.getMonth() });
                }}
                className="px-4 py-1 text-sm font-medium text-[var(--dim)] underline underline-offset-4"
              >
                এই মাসে ফিরুন
              </button>
            </div>
          ) : null}

          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs text-[var(--dim)]">
            {WEEKDAYS_SHORT.map((day) => (
              <span key={day} className="py-1">
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((date, index) => {
              if (date === null) return <span key={`blank-${index}`} />;
              const isMarked = marked.has(date);
              const isToday = date === today;
              const dayNumber = bn(Number(date.slice(8, 10)));
              return (
                <button
                  key={date}
                  type="button"
                  aria-pressed={isMarked}
                  aria-label={`${fullDateLabel(date)}: ${
                    isMarked ? "৫ ওয়াক্ত পড়েছেন" : "চিহ্ন নেই"
                  } — বদলাতে ট্যাপ করুন`}
                  onClick={() => setDay(date, !isMarked)}
                  className={
                    isMarked
                      ? `flex aspect-square flex-col items-center justify-center rounded-full bg-[var(--panel)] font-bold text-[var(--gold-soft)] ${
                          isToday ? "ring-2 ring-[var(--gold)] ring-offset-2 ring-offset-[var(--bg)]" : ""
                        }`
                      : `flex aspect-square items-center justify-center rounded-full border bg-[var(--surface)] ${
                          isToday
                            ? "border-[var(--gold)] font-bold"
                            : "border-[var(--border)] text-[var(--dim)]"
                        }`
                  }
                >
                  {isMarked ? (
                    <>
                      <Check />
                      <span className="text-xs leading-none">{dayNumber}</span>
                    </>
                  ) : (
                    <span className="text-base">{dayNumber}</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
