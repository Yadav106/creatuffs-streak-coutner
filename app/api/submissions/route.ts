import { prisma } from "@/lib/prisma";

const dayInMs = 24 * 60 * 60 * 1000;

function startOfUtcDay(value: Date) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

function daysBetween(first: Date, second: Date) {
  return Math.round((startOfUtcDay(second).getTime() - startOfUtcDay(first).getTime()) / dayInMs);
}

function calculateStreak(previousSubmissionAt: Date | null, currentDay: Date, currentStreak: number) {
  if (!previousSubmissionAt) {
    return 1;
  }

  const gap = daysBetween(previousSubmissionAt, currentDay);

  if (gap === 0) {
    return currentStreak;
  }

  if (gap === 1) {
    return currentStreak + 1;
  }

  return 1;
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    memberId?: unknown;
    day?: unknown;
    content?: unknown;
  };

  const memberId = typeof body.memberId === "string" ? body.memberId : "";
  const content = typeof body.content === "string" ? body.content : undefined;
  const dayValue = typeof body.day === "string" ? new Date(body.day) : new Date();

  if (!memberId || Number.isNaN(dayValue.getTime())) {
    return Response.json({ error: "A valid memberId and day are required." }, { status: 400 });
  }

  const day = startOfUtcDay(dayValue);

  const result = await prisma.$transaction(async (tx) => {
    const member = await tx.member.findUniqueOrThrow({
      where: { id: memberId },
    });

    const existingSubmission = await tx.submission.findUnique({
      where: {
        memberId_day: {
          memberId,
          day,
        },
      },
    });

    const submission = await tx.submission.upsert({
      where: {
        memberId_day: {
          memberId,
          day,
        },
      },
      create: {
        memberId,
        day,
        content,
      },
      update: {
        content,
      },
    });

    const shouldAdvanceStreak = !existingSubmission;
    const nextCurrentStreak = shouldAdvanceStreak
      ? calculateStreak(member.lastSubmissionAt, day, member.currentStreak)
      : member.currentStreak;
    const nextBestStreak = Math.max(member.bestStreak, nextCurrentStreak);

    const updatedMember = await tx.member.update({
      where: { id: memberId },
      data: {
        currentStreak: nextCurrentStreak,
        bestStreak: nextBestStreak,
        totalSubmissions: shouldAdvanceStreak ? { increment: 1 } : undefined,
        lastSubmissionAt: shouldAdvanceStreak ? day : member.lastSubmissionAt,
      },
    });

    return { submission, member: updatedMember };
  });

  return Response.json(result, { status: 201 });
}
