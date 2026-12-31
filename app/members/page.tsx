import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

const roster = ["Sahil", "Myst", "Prakhar", "Srishti", "Ashmitha", "Mazin", "Totah", "Tan", "Twinkle", "Fathima", "Mahrukh", "Roshan", "Aniket", "Loretta"];

function memberSlug(name: string) {
  return name.toLowerCase().replace(/\s+/g, "-");
}

function startOfUtcDay(value: Date) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

function formatDate(value: Date | null) {
  if (!value) {
    return "No submissions yet";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(value);
}

async function getMembersData() {
  const today = startOfUtcDay(new Date());

  const [members, todaysSubmissions] = await Promise.all([
    prisma.member.findMany({
      orderBy: { name: "asc" },
    }),
    prisma.submission.findMany({
      where: {
        day: today,
      },
      select: {
        memberId: true,
      },
    }),
  ]);

  const membersByName = new Map(members.map((member) => [member.name, member]));
  const todaysMemberIds = new Set(todaysSubmissions.map((submission) => submission.memberId));

  return roster.map((name) => {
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
}

export default async function MembersPage() {
  const members = await getMembersData();
  const submittedCount = members.filter((member) => member.submittedToday).length;

  return (
    <main className="min-h-screen bg-[#020a1f] text-[#edf4ff]">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:py-12">
        <header className="flex flex-col gap-5 border-b border-[#1d3766] pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#83b7ff]">Creatuffs</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-normal text-white sm:text-5xl">All members</h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-[#a9c7ef]">
              Nine writers, one daily rhythm. Each card shows personal streak progress and whether the member has
              checked in today.
            </p>
          </div>
          <nav className="flex gap-3">
            <Link href="/calendar" className="w-fit rounded-md border border-[#2d5594] bg-[#081a42] px-4 py-2 text-sm font-medium text-[#c5d9f5] transition hover:border-[#83b7ff] hover:text-white">Calendar</Link>
            <Link href="/" className="w-fit rounded-md border border-[#2d5594] bg-[#081a42] px-4 py-2 text-sm font-medium text-[#c5d9f5] transition hover:border-[#83b7ff] hover:text-white">Dashboard</Link>
          </nav>
        </header>

        <section className="rounded-lg border border-[#1d3766] bg-[#071638] p-5 shadow-2xl shadow-black/30">
          <p className="text-sm font-medium uppercase tracking-[0.16em] text-[#83b7ff]">Today</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-3xl font-semibold text-white">
              {submittedCount === 1 ? "1 member submitted" : `${submittedCount} members submitted`}
            </h2>
            <p className="text-[#a9c7ef]">
              {submittedCount > 0 ? "The group day is complete." : "The group day is not complete yet."}
            </p>
          </div>
        </section>

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => (
            <Link
              key={member.name}
              href={`/members/${memberSlug(member.name)}`}
              className="rounded-lg border border-[#1d3766] bg-[#06112c] p-5 shadow-2xl shadow-black/25"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-semibold text-white">{member.name}</h2>
                  <p className="mt-1 text-sm text-[#83b7ff]">Writing member</p>
                </div>
                <span
                  className={`rounded-md px-3 py-1 text-sm font-medium ${
                    member.submittedToday ? "bg-[#174d2e] text-[#bdf2ce]" : "bg-[#33224b] text-[#dbc8ff]"
                  }`}
                >
                  {member.submittedToday ? "Submitted" : "Not yet"}
                </span>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-3">
                <div className="rounded-md bg-[#081a42] p-4">
                  <p className="text-sm text-[#a9c7ef]">Current</p>
                  <p className="mt-2 text-3xl font-semibold text-white">{member.currentStreak}</p>
                </div>
                <div className="rounded-md bg-[#081a42] p-4">
                  <p className="text-sm text-[#a9c7ef]">Best</p>
                  <p className="mt-2 text-3xl font-semibold text-white">{member.bestStreak}</p>
                </div>
              </div>

              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#a9c7ef]">Total submissions</dt>
                  <dd className="font-medium text-white">{member.totalSubmissions}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#a9c7ef]">Last submission</dt>
                  <dd className="font-medium text-white">{formatDate(member.lastSubmissionAt)}</dd>
                </div>
              </dl>
            </Link>
          ))}
        </section>
      </section>
    </main>
  );
}
