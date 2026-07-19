import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { markTodayAsDone, unmarkTodayAsDone } from "./actions";

export const dynamic = "force-dynamic";

const roster = ["Sahil", "Myst", "Prakhar", "Srishti", "Ashmitha", "Mazin", "Totah"];
const weekDayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function memberSlug(name: string) {
  return name.toLowerCase().replace(/\s+/g, "-");
}

function startOfUtcDay(value: Date) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

function dateKey(value: Date) {
  return startOfUtcDay(value).toISOString();
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(value);
}

function getRosterName(slug: string) {
  return roster.find((name) => memberSlug(name) === slug);
}

function getDaysInMonth(year: number, month: number) {
  const days: Date[] = [];
  const cursor = new Date(Date.UTC(year, month, 1));

  while (cursor.getUTCFullYear() === year && cursor.getUTCMonth() === month) {
    days.push(new Date(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return days;
}

function buildMonthHeatmap(year: number) {
  return monthLabels.map((label, month) => {
    const days = getDaysInMonth(year, month);
    const cells: (Date | null)[] = Array.from({ length: days[0].getUTCDay() }, () => null);

    cells.push(...days);

    while (cells.length % 7 !== 0) {
      cells.push(null);
    }

    const weeks: (Date | null)[][] = [];

    for (let index = 0; index < cells.length; index += 7) {
      weeks.push(cells.slice(index, index + 7));
    }

    return { label, weeks };
  });
}

export async function generateStaticParams() {
  return roster.map((name) => ({
    slug: memberSlug(name),
  }));
}

export default async function MemberProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const name = getRosterName(slug);

  if (!name) {
    notFound();
  }

  const year = new Date().getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const nextYearStart = new Date(Date.UTC(year + 1, 0, 1));

  const member = await prisma.member.findFirst({
    where: { name },
    include: {
      submissions: {
        orderBy: { day: "desc" },
      },
    },
  });

  const submissions = member?.submissions ?? [];
  const yearSubmissions = submissions.filter(
    (submission) => submission.day >= yearStart && submission.day < nextYearStart,
  );
  const submittedDays = new Set(yearSubmissions.map((submission) => dateKey(submission.day)));
  const heatmapMonths = buildMonthHeatmap(year);
  const submittedToday = submittedDays.has(dateKey(new Date()));

  return (
    <main className="min-h-screen bg-[#020a1f] text-[#edf4ff]">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:py-12">
        <header className="flex flex-col gap-5 border-b border-[#1d3766] pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#83b7ff]">Member profile</p>
            <h1 className="mt-3 text-5xl font-semibold tracking-normal text-white sm:text-6xl">{name}</h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-[#a9c7ef]">
              Personal streak progress, current-year activity, and recent submission history.
            </p>
          </div>
          <nav className="flex gap-3">
            <Link
              href="/members"
              className="rounded-md border border-[#2d5594] bg-[#081a42] px-4 py-2 text-sm font-medium text-[#c5d9f5] transition hover:border-[#83b7ff] hover:text-white"
            >
              All members
            </Link>
            <Link
              href="/"
              className="rounded-md border border-[#2d5594] bg-[#081a42] px-4 py-2 text-sm font-medium text-[#c5d9f5] transition hover:border-[#83b7ff] hover:text-white"
            >
              Dashboard
            </Link>
          </nav>
        </header>

        <section className="rounded-lg border border-[#1d3766] bg-[#071638] p-5 shadow-2xl shadow-black/25">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.16em] text-[#83b7ff]">Today</p>
              <h2 className="mt-1 text-2xl font-semibold text-white">
                {submittedToday ? "Marked as done" : "Not marked yet"}
              </h2>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <form action={markTodayAsDone}>
                <input type="hidden" name="member" value={slug} />
                <button
                  type="submit"
                  className="w-full rounded-md bg-[#26d07c] px-4 py-2 text-sm font-semibold text-[#02140b] transition hover:bg-[#62eba4] sm:w-auto"
                >
                  Mark today as done
                </button>
              </form>
              <form action={unmarkTodayAsDone}>
                <input type="hidden" name="member" value={slug} />
                <button
                  type="submit"
                  className="w-full rounded-md border border-[#405f99] bg-[#081a42] px-4 py-2 text-sm font-semibold text-[#c5d9f5] transition hover:border-[#83b7ff] hover:text-white sm:w-auto"
                >
                  Unmark today as done
                </button>
              </form>
            </div>
          </div>
        </section>

          <section className="flex flex-row w-full gap-5">
          <div className="grow rounded-lg border border-[#1d3766] bg-[#071638] p-5 shadow-2xl shadow-black/25">
            <p className="text-sm text-[#a9c7ef]">Current streak</p>
            <p className="mt-3 text-5xl font-semibold text-white">{member?.currentStreak ?? 0}</p>
          </div>
          <div className="grow rounded-lg border border-[#1d3766] bg-[#071638] p-5 shadow-2xl shadow-black/25">
            <p className="text-sm text-[#a9c7ef]">Best streak</p>
            <p className="mt-3 text-5xl font-semibold text-white">{member?.bestStreak ?? 0}</p>
          </div>
          <div className="grow rounded-lg border border-[#1d3766] bg-[#071638] p-5 shadow-2xl shadow-black/25">
            <p className="text-sm text-[#a9c7ef]">Total submissions</p>
            <p className="mt-3 text-5xl font-semibold text-white">{member?.totalSubmissions ?? 0}</p>
          </div>
        </section>

        <section className="rounded-lg border border-[#1d3766] bg-[#06112c] p-5 shadow-2xl shadow-black/30">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.16em] text-[#83b7ff]">{year} activity</p>
              <h2 className="mt-1 text-2xl font-semibold text-white">Heatmap calendar</h2>
            </div>
            <span
              className={`w-fit rounded-md px-3 py-1 text-sm font-medium ${
                submittedToday ? "bg-[#174d2e] text-[#bdf2ce]" : "bg-[#33224b] text-[#dbc8ff]"
              }`}
            >
              {submittedToday ? "Submitted today" : "Not yet today"}
            </span>
          </div>

          <div className="mt-6 overflow-x-auto pb-2">
            <div className="min-w-[1180px]">
              <div className="flex gap-4">
                <div className="mt-7 grid grid-rows-7 gap-1 text-[10px] leading-4 text-[#6f8bb7]">
                  {weekDayLabels.map((day) => (
                    <span key={day}>{day}</span>
                  ))}
                </div>

                <div className="flex gap-5">
                  {heatmapMonths.map((month) => (
                    <div key={month.label}>
                      <p className="mb-2 h-5 text-xs text-[#83b7ff]">{month.label}</p>
                      <div className="grid grid-flow-col grid-rows-7 gap-1">
                        {month.weeks.flat().map((day, index) => {
                          const submitted = day ? submittedDays.has(dateKey(day)) : false;
                          const isFuture = day ? day > startOfUtcDay(new Date()) : false;
                          const title = day
                            ? `${formatDate(day)}: ${submitted ? "submitted" : isFuture ? "future day" : "no submission"}`
                            : "empty calendar cell";

                          return (
                            <span
                              key={day?.toISOString() ?? `${month.label}-blank-${index}`}
                              title={title}
                              aria-label={title}
                              className={`h-4 w-4 rounded-[3px] ${
                                day
                                  ? submitted
                                    ? "bg-[#26d07c] shadow-[0_0_12px_rgba(38,208,124,0.35)]"
                                    : isFuture
                                      ? "bg-[#081a42]"
                                      : "bg-[#102855]"
                                  : "bg-transparent"
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-[#1d3766] bg-[#06112c] shadow-2xl shadow-black/30">
          <div className="border-b border-[#1d3766] px-5 py-4">
            <h2 className="text-xl font-semibold text-white">Recent submissions</h2>
          </div>
          <div className="divide-y divide-[#102855]">
            {submissions.slice(0, 10).length > 0 ? (
              submissions.slice(0, 10).map((submission) => (
                <div key={submission.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-white">{formatDate(submission.day)}</p>
                    <p className="text-sm text-[#a9c7ef]">Submitted at {formatDate(submission.submittedAt)}</p>
                  </div>
                  <span className="w-fit rounded-md bg-[#174d2e] px-3 py-1 text-sm font-medium text-[#bdf2ce]">
                    Submitted
                  </span>
                </div>
              ))
            ) : (
              <p className="px-5 py-8 text-[#a9c7ef]">No submissions have been recorded for {name} yet.</p>
            )}
          </div>
        </section>
      </section>
    </main>
  );
}
