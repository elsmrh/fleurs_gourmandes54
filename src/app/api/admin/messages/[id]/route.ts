import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = ["NEW", "READ", "REPLIED", "ARCHIVED"] as const;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();

    const data: { status?: string; adminNote?: string | null } = {};

    if (body.status !== undefined) {
      const normalized = String(body.status).toUpperCase();
      if (!ALLOWED_STATUSES.includes(normalized as (typeof ALLOWED_STATUSES)[number])) {
        return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
      }
      data.status = normalized;
    }

    if (body.adminNote !== undefined) {
      const note = typeof body.adminNote === "string" ? body.adminNote.trim().slice(0, 2000) : "";
      data.adminNote = note.length > 0 ? note : null;
    }

    const updated = await prisma.contactMessage.update({
      where: { id },
      data,
    });

    const unreadCount = await prisma.contactMessage.count({
      where: { status: "NEW" },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/messages");

    return NextResponse.json({ message: updated, unreadCount });
  } catch (error) {
    console.error("Failed to update contact message:", error);
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour du message." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    await prisma.contactMessage.delete({ where: { id } });

    const unreadCount = await prisma.contactMessage.count({
      where: { status: "NEW" },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/messages");

    return NextResponse.json({ success: true, unreadCount });
  } catch (error) {
    console.error("Failed to delete contact message:", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression du message." },
      { status: 500 }
    );
  }
}
