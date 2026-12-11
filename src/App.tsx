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
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="text-[var(--gold)]">
      <path
        fill="currentColor"
        d="M20.6 15.2A9.5 9.5 0 1 1 8.8 3.4a7.6 7.6 0 1 0 11.8 11.8Z"
      />
    </svg>
  );
}

function Check({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none">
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
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none">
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
  // Milestone celebration is an overlay (never affects layout); tap to dismiss.
  const [celebrationDismissedFor, setCelebrationDismissedFor] = useState<number | null>(null);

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

  const showCelebration =
    milestone.justHit && milestone.earned !== null && celebrationDismissedFor !== data.currentStreak;

  return (
    <div className="relative h-dvh overflow-hidden overscroll-none bg-[var(--bg)] text-[var(--text)]">
      <main className="fit-gaps mx-auto flex h-full w-full max-w-md flex-col items-center gap-2 px-4 pt-2 pb-2">
        {/* Top row: date + best streak, one line */}
        <div className="flex w-full items-center justify-between text-xs text-[var(--dim)]">
          <p>আজ · {longDateLabel(today)}</p>
          <p>
            Best streak{" "}
            <span className="font-bold text-[var(--text)]">{bn(data.bestStreak)} দিন</span>
          </p>
        </div>

        {/* Arched panel: the streak itself — compact so everything fits one screen */}
        <section
          aria-label="Current streak"
          className="w-full rounded-t-[6rem] rounded-b-[1.5rem] bg-[var(--panel)] px-4 pt-2 pb-2.5 text-center text-[var(--panel-text)] shadow-lg"
        >
          <div className="flex items-center justify-center gap-1.5">
            <Crescent />
            <p className="text-xs text-[var(--panel-dim)]">Current streak</p>
          </div>
          <div className="streak-circle mx-auto mt-1.5 flex size-[108px] flex-col items-center justify-center rounded-full border-2 border-[var(--gold)]">
            <span className="streak-num text-[clamp(36px,11vw,44px)] leading-none font-bold tabular-nums">
              {bn(data.currentStreak)}
            </span>
            <span className="mt-0.5 text-xs text-[var(--panel-dim)]">দিন</span>
          </div>
        </section>

        {/* Milestone — one compact row: earned badge + thin progress bar + days left */}
        <div
          className="flex min-h-6 w-full items-center gap-2"
          role="status"
          aria-label={
            milestone.next
              ? `${milestone.next.days} দিনের milestone-এ আর ${milestone.daysToNext} দিন বাকি`
              : "সব milestone পূর্ণ হয়েছে"
          }
        >
          {milestone.earned ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--gold)] px-2.5 py-1 text-xs font-bold whitespace-nowrap text-[var(--gold)]">
              <Star size={12} /> {milestone.earned.label}
            </span>
          ) : (
            <span className="shrink-0 text-xs whitespace-nowrap text-[var(--dim)]">
              পরের milestone
            </span>
          )}
          {milestone.next ? (
            <>
              <div
                className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--border)]"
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
              <span className="shrink-0 text-xs whitespace-nowrap text-[var(--dim)]">
                আর {bn(milestone.daysToNext)} দিন
              </span>
            </>
          ) : (
            <span className="text-xs font-bold text-[var(--gold)]">সব milestone পূর্ণ!</span>
          )}
        </div>

        {/* Today — one big toggle switch */}
        <button
          type="button"
          role="switch"
          aria-checked={data.todayMarked}
          aria-label="আজ ৫ ওয়াক্ত পড়েছি"
          onClick={() => setDay(data.today, !data.todayMarked)}
          className="flex min-h-14 w-full shrink-0 items-center justify-between gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
        >
          <span className="text-left">
            <span className="block text-lg leading-7 font-bold">আজ ৫ ওয়াক্ত পড়েছি</span>
            <span
              className={`block text-sm leading-5 ${
                data.todayMarked ? "font-bold text-[#16a34a]" : "text-[var(--dim)]"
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
          className={`w-full shrink-0 rounded-2xl border bg-[var(--surface)] px-3.5 py-2 ${
            data.todayMarked
              ? "border-[var(--gold)] ring-1 ring-[var(--gold)]"
              : "border-[var(--border)]"
          }`}
        >
          <h2 className="text-[13px] font-bold">আজকের হাদিস</h2>
          <p className="hadith-text mt-1 line-clamp-3 text-[13px] leading-[19px]">{hadith.text}</p>
          <p className="mt-1 text-xs text-[var(--dim)]">— {hadith.source}</p>
        </section>

        {/* Calendar: flexible rows fill the remaining screen — tap any day to change it */}
        <section aria-label="ক্যালেন্ডার" className="flex min-h-0 w-full flex-1 flex-col">
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="আগের মাস"
              onClick={() => moveMonth(-1)}
              className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]"
            >
              <Chevron direction="left" />
            </button>
            <h2 className="text-base font-bold">{monthLabel(view.year, view.month)}</h2>
            <button
              type="button"
              aria-label="পরের মাস"
              onClick={() => moveMonth(1)}
              className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]"
            >
              <Chevron direction="right" />
            </button>
          </div>

          {!isCurrentMonth ? (
            <div className="mt-1 text-center">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setView({ year: now.getFullYear(), month: now.getMonth() });
                }}
                className="px-2 py-0 text-[11px] leading-4 font-medium text-[var(--dim)] underline underline-offset-4"
              >
                এই মাসে ফিরুন
              </button>
            </div>
          ) : null}

          <div className="mt-1 grid grid-cols-7 gap-1 text-center text-[11px] leading-4 text-[var(--dim)]">
            {WEEKDAYS_SHORT.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>

          <div className="mt-1 grid min-h-0 flex-1 auto-rows-fr grid-cols-7 gap-1">
            {cells.map((date, index) => {
              if (date === null) return <span key={`blank-${index}`} className="min-h-0" />;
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
                      ? `flex min-h-0 items-center justify-center gap-0.5 rounded-full bg-[var(--panel)] text-sm font-bold text-[var(--gold-soft)] ${
                          isToday ? "ring-2 ring-[var(--gold)]" : ""
                        }`
                      : `flex min-h-0 items-center justify-center rounded-full border bg-[var(--surface)] text-sm ${
                          isToday
                            ? "border-[var(--gold)] font-bold"
                            : "border-[var(--border)] text-[var(--dim)]"
                        }`
                  }
                >
                  {isMarked ? (
                    <>
                      <Check size={12} />
                      <span>{dayNumber}</span>
                    </>
                  ) : (
                    <span>{dayNumber}</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Milestone celebration — overlay only, never pushes layout or causes scroll */}
      {showCelebration && milestone.earned ? (
        <button
          type="button"
          onClick={() => setCelebrationDismissedFor(data.currentStreak)}
          className="celebrate-pop absolute inset-x-4 top-2 z-20 rounded-3xl border-2 border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-3 text-center shadow-xl"
          role="status"
          aria-label="Milestone celebration — বন্ধ করতে ট্যাপ করুন"
        >
          <span className="flex justify-center text-[var(--gold)]">
            <Star size={24} />
          </span>
          <span className="mt-0.5 block text-base font-bold text-[var(--text)]">
            মাশাআল্লাহ! {bn(milestone.earned.days)} দিনের streak!
          </span>
          <span className="mt-0.5 block text-xs text-[var(--dim)]">
            {milestone.earned.label} পূর্ণ হলো — এভাবেই চালিয়ে যান · বন্ধ করতে ট্যাপ করুন
          </span>
        </button>
      ) : null}
    </div>
  );
}
