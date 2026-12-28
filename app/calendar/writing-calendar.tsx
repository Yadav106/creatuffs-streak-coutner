"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markDayAsDone, unmarkDayAsDone } from "../members/[slug]/actions";

type WritingCalendarProps = {
  roster: string[];
  submittedDaysByName: Record<string, string[]>;
};

const monthFormatter = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });
const dateFormatter = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const dayInMs = 24 * 60 * 60 * 1000;

function dayKey(value: Date) {
  return value.toISOString().slice(0, 10);
}

function monthStart(value: Date) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), 1));
}

function monthDays(value: Date) {
  const first = monthStart(value);
  const leadingBlanks = first.getUTCDay();
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: lastDay }, (_, index) => new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), index + 1))),
  ];
}

export function WritingCalendar({ roster, submittedDaysByName }: WritingCalendarProps) {
  const router = useRouter();
  const [currentMonth, setCurrentMonth] = useState(() => monthStart(new Date()));
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [daysByName, setDaysByName] = useState(submittedDaysByName);
  const [isPending, startTransition] = useTransition();
  const today = useMemo(() => new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z"), []);
  const days = useMemo(() => monthDays(currentMonth), [currentMonth]);
  const groupSubmissionDays = useMemo(
    () => new Set(Object.values(daysByName).flat()),
    [daysByName],
  );

  const selectedKey = selectedDay ? dayKey(selectedDay) : "";
  const submittedNames = selectedKey ? roster.filter((name) => daysByName[name]?.includes(selectedKey)) : [];

  function moveMonth(offset: number) {
    setCurrentMonth((month) => new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + offset, 1)));
  }

  function groupStreakOn(day: Date) {
    if (!groupSubmissionDays.has(dayKey(day))) return 0;

    let streak = 0;
    let cursor = day;
    while (groupSubmissionDays.has(dayKey(cursor))) {
      streak += 1;
      cursor = new Date(cursor.getTime() - dayInMs);
    }
    return streak;
  }

  function updateWritingStatus(name: string, checked: boolean) {
    if (!selectedDay) return;

    const key = dayKey(selectedDay);
    setDaysByName((current) => ({
      ...current,
      [name]: checked ? [...new Set([...current[name], key])] : current[name].filter((day) => day !== key),
    }));

    const formData = new FormData();
    formData.set("member", name.toLowerCase().replace(/\s+/g, "-"));
    formData.set("day", selectedDay.toISOString());

    startTransition(async () => {
      try {
        if (checked) {
          await markDayAsDone(formData);
        } else {
          await unmarkDayAsDone(formData);
        }
        router.refresh();
      } catch {
        setDaysByName((current) => ({
          ...current,
          [name]: checked ? current[name].filter((day) => day !== key) : [...new Set([...current[name], key])],
        }));
      }
    });
  }

  return (
    <>
      <section className="rounded-lg border border-[#1d3766] bg-[#06112c] p-4 shadow-2xl shadow-black/30 sm:p-6">
        <div className="mb-6 flex items-center justify-between gap-3">
          <button type="button" onClick={() => moveMonth(-1)} className="rounded-md border border-[#2d5594] bg-[#081a42] px-3 py-2 text-sm font-medium text-[#c5d9f5] hover:border-[#83b7ff] hover:text-white" aria-label="Previous month">
            ←
          </button>
          <h2 className="text-xl font-semibold text-white sm:text-2xl">{monthFormatter.format(currentMonth)}</h2>
          <button type="button" onClick={() => moveMonth(1)} className="rounded-md border border-[#2d5594] bg-[#081a42] px-3 py-2 text-sm font-medium text-[#c5d9f5] hover:border-[#83b7ff] hover:text-white" aria-label="Next month">
            →
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <div key={day} className="pb-1 text-center text-xs font-medium text-[#83b7ff]">{day}</div>)}
          {days.map((day, index) => {
            if (!day) return <div key={`blank-${index}`} className="aspect-square" />;
            const key = dayKey(day);
            const submittedCount = roster.filter((name) => daysByName[name]?.includes(key)).length;
            const streak = groupStreakOn(day);
            const future = day.getTime() > today.getTime();
            return (
              <button
                key={key}
                type="button"
                disabled={future}
                onClick={() => setSelectedDay(day)}
                className={`aspect-square rounded-md border p-1 text-center transition sm:p-2 ${future ? "cursor-not-allowed border-[#102855] bg-[#050d22] text-[#405477]" : submittedCount > 0 ? "border-[#247a50] bg-[#174d2e] text-[#e7fff0] hover:bg-[#21643a]" : "border-[#1d3766] bg-[#081a42] text-[#c5d9f5] hover:border-[#83b7ff]"}`}
                aria-label={`${dateFormatter.format(day)}: ${submittedCount} submissions, group streak ${streak}`}
              >
                <span className="block text-sm font-semibold sm:text-base">{day.getUTCDate()}</span>
                <span className="hidden text-[10px] text-[#bdf2ce] sm:block">{submittedCount ? `${streak} day streak` : "0 streak"}</span>
                <span className="block text-[10px] text-[#a9c7ef] sm:hidden">{streak}</span>
              </button>
            );
          })}
        </div>
      </section>

      {selectedDay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#010613]/80 p-4" role="dialog" aria-modal="true" aria-labelledby="calendar-modal-title" onMouseDown={() => setSelectedDay(null)}>
          <section className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-lg border border-[#2d5594] bg-[#071638] p-5 shadow-2xl shadow-black/60" onMouseDown={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 border-b border-[#1d3766] pb-4">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.16em] text-[#83b7ff]">Writing status</p>
                <h2 id="calendar-modal-title" className="mt-1 text-2xl font-semibold text-white">{dateFormatter.format(selectedDay)}</h2>
              </div>
              <button type="button" onClick={() => setSelectedDay(null)} className="rounded-md px-2 py-1 text-xl text-[#a9c7ef] hover:bg-[#0c214e] hover:text-white" aria-label="Close">×</button>
            </div>
            <p className="mt-4 text-sm leading-6 text-[#a9c7ef]">Tick each person who completed their writing on this day. Changes save automatically.</p>
            <div className="mt-5 divide-y divide-[#102855]">
              {roster.map((name) => {
                const checked = submittedNames.includes(name);
                return (
                  <label key={name} className="flex cursor-pointer items-center justify-between gap-4 py-3 text-white">
                    <span className="font-medium">{name}</span>
                    <input type="checkbox" checked={checked} disabled={isPending} onChange={(event) => updateWritingStatus(name, event.target.checked)} className="h-5 w-5 accent-[#26d07c]" />
                  </label>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
