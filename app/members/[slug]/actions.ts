"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

const roster = ["Sahil", "Myst", "Prakhar", "Srishti", "Ashmitha", "Mazin", "Totah", "Tan", "Twinkle", "Fathima", "Mahrukh", "Roshan", "Aniket", "Loretta"];
const dayInMs = 24 * 60 * 60 * 1000;

function memberSlug(name: string) {
  return name.toLowerCase().replace(/\s+/g, "-");
}

function startOfUtcDay(value: Date) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

function getActionDay(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !value) {
    return startOfUtcDay(new Date());
  }

  const day = new Date(value);

  if (Number.isNaN(day.getTime())) {
    throw new Error("A valid day is required.");
  }

  return startOfUtcDay(day);
}

function getRosterName(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    throw new Error("Member is required.");
  }

  const member = roster.find((name) => memberSlug(name) === value);

  if (!member) {
    throw new Error("Unknown member.");
  }

  return member;
}

function uniqueSortedDays(days: Date[]) {
  return Array.from(new Set(days.map((day) => startOfUtcDay(day).toISOString())))
    .map((day) => new Date(day))
    .sort((first, second) => first.getTime() - second.getTime());
}

function calculateStreakStats(days: Date[]) {
  const sortedDays = uniqueSortedDays(days);
  let bestStreak = 0;
  let runningStreak = 0;
  let previousDay: Date | null = null;

  for (const day of sortedDays) {
    const isConsecutive = previousDay && day.getTime() - previousDay.getTime() === dayInMs;
    runningStreak = isConsecutive ? runningStreak + 1 : 1;
    bestStreak = Math.max(bestStreak, runningStreak);
    previousDay = day;
  }

  return {
    currentStreak: runningStreak,
    bestStreak,
    totalSubmissions: sortedDays.length,
    lastSubmissionAt: sortedDays.at(-1) ?? null,
  };
}

async function recalculateMemberStats(memberId: string) {
  const submissions = await prisma.submission.findMany({
    where: { memberId },
    select: { day: true },
    orderBy: { day: "asc" },
  });
  const stats = calculateStreakStats(submissions.map((submission) => submission.day));

  await prisma.member.update({
    where: { id: memberId },
    data: stats,
  });
}

async function findOrCreateMember(name: string) {
  const existingMember = await prisma.member.findFirst({
    where: { name },
  });

  if (existingMember) {
    return existingMember;
  }

  return prisma.member.create({
    data: { name },
  });
}

export async function markDayAsDone(formData: FormData) {
  const name = getRosterName(formData.get("member"));
  const member = await findOrCreateMember(name);
  const day = getActionDay(formData.get("day"));

  await prisma.submission.upsert({
    where: {
      memberId_day: {
        memberId: member.id,
        day,
      },
    },
    create: {
      memberId: member.id,
      day,
    },
    update: {},
  });

  await recalculateMemberStats(member.id);
  revalidatePath("/");
  revalidatePath("/calendar");
  revalidatePath("/members");
  revalidatePath(`/members/${memberSlug(name)}`);
}

export async function unmarkDayAsDone(formData: FormData) {
  const name = getRosterName(formData.get("member"));
  const member = await prisma.member.findFirst({
    where: { name },
  });

  if (!member) {
    revalidatePath(`/members/${memberSlug(name)}`);
    return;
  }

  await prisma.submission.deleteMany({
    where: {
      memberId: member.id,
      day: getActionDay(formData.get("day")),
    },
  });

  await recalculateMemberStats(member.id);
  revalidatePath("/");
  revalidatePath("/calendar");
  revalidatePath("/members");
  revalidatePath(`/members/${memberSlug(name)}`);
}

export async function markTodayAsDone(formData: FormData) {
  return markDayAsDone(formData);
}

export async function unmarkTodayAsDone(formData: FormData) {
  return unmarkDayAsDone(formData);
}
