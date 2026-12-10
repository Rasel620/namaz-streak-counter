import { useEffect, useMemo, useState } from "react";
import {
  WEEKDAYS_SHORT,
  bn,
  computeState,
  dateString,
  fullDateLabel,
  localToday,
  longDateLabel,
  monthLabel,
} from "./streak";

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

  const setDay = (date: string, isMarked: boolean) => {
    setMarked((prev) => {
      const next = new Set(prev);
      if (isMarked) next.add(date);
      else next.delete(date);
      return next;
    });
  };

  const statusLine = data.todayMarked
    ? "আজকের ৫ ওয়াক্ত হয়ে গেছে"
    : data.currentStreak > 0
      ? "আজ পড়লেই streak বাড়বে"
      : data.totalDays > 0
        ? "আজ থেকে আবার শুরু করুন"
        : "আজ থেকে streak শুরু করুন";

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
          <p className="mt-4 min-h-6 text-base" role="status">
            {statusLine}
          </p>
        </section>

        <p className="text-base text-[var(--dim)]">
          Best streak{" "}
          <span className="text-xl font-bold text-[var(--text)]">
            {bn(data.bestStreak)} দিন
          </span>
        </p>

        {/* Today's yes */}
        <div className="flex w-full flex-col items-center gap-1">
          {data.todayMarked ? (
            <>
              <p className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[var(--panel)] text-lg font-bold text-[var(--panel-text)]">
                <Check /> হ্যাঁ, আজ পড়েছি
              </p>
              <button
                type="button"
                onClick={() => setDay(data.today, false)}
                className="px-4 py-2 text-sm text-[var(--dim)] underline underline-offset-4"
              >
                ভুল হয়েছে, বাতিল করুন
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setDay(data.today, true)}
              className="h-14 w-full rounded-full bg-[var(--gold)] text-lg font-bold text-[#0b3d2e] shadow"
            >
              হ্যাঁ, আজ ৫ ওয়াক্ত পড়েছি
            </button>
          )}
        </div>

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

          <p className="mt-3 text-center text-sm text-[var(--dim)]">
            যেকোনো দিনে ট্যাপ করলেই সেই দিনের অবস্থা বদলে যাবে
          </p>
        </section>
      </main>
    </div>
  );
}
