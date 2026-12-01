import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = ["NEW", "READ", "REPLIED", "ARCHIVED"] as const;

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const statusParam = request.nextUrl.searchParams.get("status")?.toUpperCase();
    const countOnly = request.nextUrl.searchParams.get("countOnly") === "true";

    if (countOnly) {
      const unreadCount = await prisma.contactMessage.count({
        where: { status: "NEW" },
      });
      return NextResponse.json({ unreadCount });
    }

    const filterStatus =
      statusParam && ALLOWED_STATUSES.includes(statusParam as (typeof ALLOWED_STATUSES)[number])
        ? statusParam
        : undefined;

    const [messages, groupedCounts] = await Promise.all([
      prisma.contactMessage.findMany({
        where: filterStatus ? { status: filterStatus } : undefined,
        orderBy: { createdAt: "desc" },
      }),
      prisma.contactMessage.groupBy({
        by: ["status"],
        _count: true,
      }),
    ]);

    const counts: Record<string, number> = {
      ALL: 0,
      NEW: 0,
      READ: 0,
      REPLIED: 0,
      ARCHIVED: 0,
    };

    for (const row of groupedCounts) {
      counts[row.status] = row._count;
      counts.ALL += row._count;
    }

    return NextResponse.json({
      messages,
      unreadCount: counts.NEW,
      counts,
    });
  } catch (error) {
    console.error("Failed to fetch admin messages:", error);
    return NextResponse.json(
      { error: "Erreur lors du chargement des messages." },
      { status: 500 }
    );
  }
}
