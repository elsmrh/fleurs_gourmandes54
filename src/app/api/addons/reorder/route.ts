import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function PUT(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const items: { id: string; sortOrder: number }[] = await request.json();
    if (!Array.isArray(items)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    await prisma.$transaction(
      items.map((item) =>
        prisma.addon.update({
          where: { id: item.id },
          data: { sortOrder: item.sortOrder },
        })
      )
    );

    revalidatePath("/commander");
    revalidatePath("/admin/options");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to reorder addons:", error);
    return NextResponse.json({ error: "Failed to reorder" }, { status: 500 });
  }
}
