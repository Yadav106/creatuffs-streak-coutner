"use client";

import { useState } from "react";
import { markDayAsDone, unmarkDayAsDone } from "./actions";

type HeatmapDay = {
  iso: string;
  label: string;
  submitted: boolean;
  future: boolean;
};

type HeatmapMonth = {
  label: string;
  days: (HeatmapDay | null)[];
};

type MemberHeatmapProps = {
  memberSlug: string;
  months: HeatmapMonth[];
};

export function MemberHeatmap({ memberSlug, months }: MemberHeatmapProps) {
  const [selectedDay, setSelectedDay] = useState<HeatmapDay | null>(null);

  return (
    <>
      <div className="mt-6 overflow-x-auto pb-2">
        <div className="min-w-[1180px]">
          <div className="flex gap-4">
            <div className="mt-7 grid grid-rows-7 gap-1 text-[10px] leading-4 text-[#6f8bb7]">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="flex gap-5">
              {months.map((month) => (
                <div key={month.label}>
                  <p className="mb-2 h-5 text-xs text-[#83b7ff]">{month.label}</p>
                  <div className="grid grid-flow-col grid-rows-7 gap-1">
                    {month.days.map((day, index) =>
                      day ? (
                        <button
                          key={day.iso}
                          type="button"
                          title={`${day.label}: ${day.submitted ? "submitted" : day.future ? "future day" : "no submission"}`}
                          aria-label={`${day.label}: ${day.submitted ? "submitted" : day.future ? "future day" : "no submission"}`}
                          onClick={() => setSelectedDay(day)}
                          className={`h-4 w-4 rounded-[3px] transition hover:ring-2 hover:ring-[#83b7ff] focus:outline-none focus:ring-2 focus:ring-[#83b7ff] ${
                            day.submitted
                              ? "bg-[#26d07c] shadow-[0_0_12px_rgba(38,208,124,0.35)]"
                              : day.future
                                ? "bg-[#081a42]"
                                : "bg-[#102855]"
                          }`}
                        />
                      ) : (
                        <span key={`${month.label}-blank-${index}`} className="h-4 w-4 rounded-[3px] bg-transparent" />
                      ),
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {selectedDay ? (
        <div className="mt-5 rounded-lg border border-[#1d3766] bg-[#071638] p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-[#83b7ff]">Selected day</p>
              <p className="mt-1 text-xl font-semibold text-white">{selectedDay.label}</p>
              <p className="mt-1 text-sm text-[#a9c7ef]">
                {selectedDay.submitted ? "Currently marked as done." : "Currently not marked."}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <form action={markDayAsDone}>
                <input type="hidden" name="member" value={memberSlug} />
                <input type="hidden" name="day" value={selectedDay.iso} />
                <button
                  type="submit"
                  className="w-full rounded-md bg-[#26d07c] px-4 py-2 text-sm font-semibold text-[#02140b] transition hover:bg-[#62eba4] sm:w-auto"
                >
                  Mark this day as done
                </button>
              </form>
              <form action={unmarkDayAsDone}>
                <input type="hidden" name="member" value={memberSlug} />
                <input type="hidden" name="day" value={selectedDay.iso} />
                <button
                  type="submit"
                  className="w-full rounded-md border border-[#405f99] bg-[#081a42] px-4 py-2 text-sm font-semibold text-[#c5d9f5] transition hover:border-[#83b7ff] hover:text-white sm:w-auto"
                >
                  Unmark this day
                </button>
              </form>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="rounded-md border border-transparent px-4 py-2 text-sm font-semibold text-[#a9c7ef] transition hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
