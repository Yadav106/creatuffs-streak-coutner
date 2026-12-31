import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { WritingCalendar } from "./writing-calendar";

export const dynamic = "force-dynamic";

const roster = ["Sahil", "Myst", "Prakhar", "Srishti", "Ashmitha", "Mazin", "Totah", "Tan", "Twinkle", "Fathima", "Mahrukh", "Roshan", "Aniket", "Loretta"];

function dateKey(value: Date) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate())).toISOString().slice(0, 10);
}

export default async function CalendarPage() {
  const submissions = await prisma.submission.findMany({
    select: {
      day: true,
      member: { select: { name: true } },
    },
  });

  const submittedDaysByName = Object.fromEntries(roster.map((name) => [name, [] as string[]]));

  for (const submission of submissions) {
    if (submission.member.name in submittedDaysByName) {
      submittedDaysByName[submission.member.name].push(dateKey(submission.day));
    }
  }

  return (
    <main className="min-h-screen bg-[#020a1f] text-[#edf4ff]">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6 lg:py-12">
        <header className="flex flex-col gap-5 border-b border-[#1d3766] pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#83b7ff]">Creatuffs</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-normal text-white sm:text-5xl">Writing calendar</h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-[#a9c7ef]">
              Pick a day to review or update who wrote. A green date means at least one member submitted.
            </p>
          </div>
          <nav className="flex gap-3">
            <Link href="/members" className="rounded-md border border-[#2d5594] bg-[#081a42] px-4 py-2 text-sm font-medium text-[#c5d9f5] transition hover:border-[#83b7ff] hover:text-white">
              All members
            </Link>
            <Link href="/" className="rounded-md border border-[#2d5594] bg-[#081a42] px-4 py-2 text-sm font-medium text-[#c5d9f5] transition hover:border-[#83b7ff] hover:text-white">
              Dashboard
            </Link>
          </nav>
        </header>

        <WritingCalendar roster={roster} submittedDaysByName={submittedDaysByName} />
      </section>
    </main>
  );
}
