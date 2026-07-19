import { prisma } from "@/lib/prisma";

export async function GET() {
  const members = await prisma.member.findMany({
    orderBy: [{ currentStreak: "desc" }, { bestStreak: "desc" }, { name: "asc" }],
    include: {
      submissions: {
        orderBy: { day: "desc" },
        take: 7,
      },
    },
  });

  return Response.json({ members });
}

export async function POST(request: Request) {
  const body = (await request.json()) as { name?: unknown };
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!name) {
    return Response.json({ error: "Member name is required." }, { status: 400 });
  }

  const member = await prisma.member.create({
    data: { name },
  });

  return Response.json({ member }, { status: 201 });
}
