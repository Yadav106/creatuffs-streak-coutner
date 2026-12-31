import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

const roster = ["Sahil", "Myst", "Prakhar", "Srishti", "Ashmitha", "Mazin", "Totah", "Tan", "Twinkle", "Fathima", "Mahrukh", "Roshan", "Aniket", "Loretta"];
const dayInMs = 24 * 60 * 60 * 1000;

function startOfUtcDay(value: Date) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

function formatDate(value: Date | null) {
  if (!value) {
    return "No submissions";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(value);
}

function dateKey(value: Date) {
  return startOfUtcDay(value).toISOString();
}

function calculateGroupStreak(submissionDays: Set<string>, today: Date) {
  let streak = 0;
  const todayStart = startOfUtcDay(today);
  let cursor = submissionDays.has(todayStart.toISOString())
    ? todayStart
    : new Date(todayStart.getTime() - dayInMs);

  while (submissionDays.has(cursor.toISOString())) {
    streak += 1;
    cursor = new Date(cursor.getTime() - dayInMs);
  }

  return streak;
}

function memberSlug(name: string) {
  return name.toLowerCase().replace(/\s+/g, "-");
}

async function getDashboardData() {
  const today = startOfUtcDay(new Date());
  const todayKey = today.toISOString();

  const [members, submissions] = await Promise.all([
    prisma.member.findMany({
      include: {
        submissions: {
          orderBy: { day: "desc" },
          take: 12,
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.submission.findMany({
      select: {
        day: true,
        memberId: true,
      },
      orderBy: { day: "desc" },
    }),
  ]);

  const membersByName = new Map(members.map((member) => [member.name, member]));
  const todaysMemberIds = new Set(
    submissions.filter((submission) => dateKey(submission.day) === todayKey).map((submission) => submission.memberId),
  );
  const submittedDays = new Set(submissions.map((submission) => dateKey(submission.day)));

  const memberRows = roster.map((name) => {
    const member = membersByName.get(name);
    const submittedToday = member ? todaysMemberIds.has(member.id) : false;

    return {
      name,
      currentStreak: member?.currentStreak ?? 0,
      bestStreak: member?.bestStreak ?? 0,
      totalSubmissions: member?.totalSubmissions ?? 0,
      lastSubmissionAt: member?.lastSubmissionAt ?? null,
      submittedToday,
    };
  });

  return {
    groupStreak: calculateGroupStreak(submittedDays, today),
    todayComplete: todaysMemberIds.size > 0,
    todaySubmissionCount: todaysMemberIds.size,
    submittedTodayNames: memberRows.filter((member) => member.submittedToday).map((member) => member.name),
    memberRows,
  };
}

export default async function Home() {
  const data = await getDashboardData();
  const todayStatus = data.todayComplete ? "Today is complete" : "Today is incomplete";
  const submissionLabel =
    data.todaySubmissionCount === 1 ? "1 submission today" : `${data.todaySubmissionCount} submissions today`;

  return (
    <main className="min-h-screen bg-[#020a1f] text-[#edf4ff]">
      <section className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 py-8 sm:px-6 lg:py-12">
        <header className="mb-10 w-full text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#83b7ff]">Creatuffs</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal text-white sm:text-5xl">
            Writing streak tracker
          </h1>
        </header>

        <section className="flex min-h-[46vh] w-full flex-col items-center justify-center text-center">
          <div className="text-[8rem] leading-none drop-shadow-[0_0_42px_rgba(255,116,46,0.45)] sm:text-[11rem]">
            🔥
          </div>
          <div className="mt-3 flex items-end justify-center gap-3">
            <span className="text-8xl font-semibold leading-none text-white sm:text-9xl">{data.groupStreak}</span>
            <span className="pb-3 text-2xl font-medium text-[#a9c7ef] sm:text-3xl">
              {data.groupStreak === 1 ? "day" : "days"}
            </span>
          </div>
          <p className="mt-3 mb-10 text-lg font-medium text-[#83b7ff]">Current group streak</p>
        </section>

        <section className="w-full max-w-3xl rounded-lg border border-[#1d3766] bg-[#071638] p-5 text-center shadow-2xl shadow-black/30 sm:p-7">
          <h2 className="text-3xl font-semibold tracking-normal text-white">{todayStatus}</h2>
          <p className="mt-3 text-xl text-[#c5d9f5]">{submissionLabel}</p>
          <p className="mt-5 rounded-md bg-[#0c214e] px-4 py-3 text-sm text-[#a9c7ef]">
            {data.submittedTodayNames.length > 0
              ? `${data.submittedTodayNames.join(", ")} submitted today.`
              : "No one has submitted yet."}
          </p>
        </section>

        <nav className="mt-6 flex justify-center gap-3">
          <Link
            href="/members"
            className="rounded-md border border-[#2d5594] bg-[#081a42] px-4 py-2 text-sm font-medium text-[#c5d9f5] transition hover:border-[#83b7ff] hover:text-white"
          >
            All members
          </Link>
          <Link
            href="/calendar"
            className="rounded-md border border-[#2d5594] bg-[#081a42] px-4 py-2 text-sm font-medium text-[#c5d9f5] transition hover:border-[#83b7ff] hover:text-white"
          >
            Calendar
          </Link>
        </nav>

        <section className="mt-8 w-full overflow-hidden rounded-lg border border-[#1d3766] bg-[#06112c] shadow-2xl shadow-black/30">
          <div className="border-b border-[#1d3766] px-5 py-4">
            <h2 className="text-xl font-semibold tracking-normal text-white">Member summary</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#1d3766] bg-[#081a42] text-sm text-[#a9c7ef]">
                  <th className="px-5 py-4 font-medium">Name</th>
                  <th className="px-5 py-4 font-medium">Current streak</th>
                  <th className="px-5 py-4 font-medium">Best streak</th>
                  <th className="px-5 py-4 font-medium">Total submissions</th>
                  <th className="px-5 py-4 font-medium">Last submission</th>
                  <th className="px-5 py-4 font-medium">Today</th>
                </tr>
              </thead>
              <tbody>
                {data.memberRows.map((member) => (
                  <tr key={member.name} className="border-b border-[#102855] text-[#edf4ff] last:border-b-0">
                    <td className="px-5 py-4 font-medium text-white">
                      <Link
                        key={member.name}
                        href={`/members/${memberSlug(member.name)}`}
                      >
                        {member.name}
                      </Link>
                    </td>
                    <td className="px-5 py-4">{member.currentStreak}</td>
                    <td className="px-5 py-4">{member.bestStreak}</td>
                    <td className="px-5 py-4">{member.totalSubmissions}</td>
                    <td className="px-5 py-4 text-[#a9c7ef]">{formatDate(member.lastSubmissionAt)}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-md px-3 py-1 text-sm font-medium ${member.submittedToday ? "bg-[#174d2e] text-[#bdf2ce]" : "bg-[#33224b] text-[#dbc8ff]"
                          }`}
                      >
                        {member.submittedToday ? "Submitted" : "Not yet"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </section>
    </main>
  );
}
