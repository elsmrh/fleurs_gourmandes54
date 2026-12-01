import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id } = await params;
    const body = await request.json();

    const data: {
      name?: string;
      description?: string | null;
      price?: number;
      imageUrl?: string | null;
      isActive?: boolean;
      sortOrder?: number;
    } = {};

    if (body.name !== undefined) {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (!name) {
        return NextResponse.json({ error: "Le nom de l'option est requis." }, { status: 400 });
      }
      data.name = name;
    }

    if (body.description !== undefined) {
      data.description =
        typeof body.description === "string" && body.description.trim()
          ? body.description.trim()
          : null;
    }

    if (body.price !== undefined) {
      const parsedPrice = Number(body.price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        return NextResponse.json({ error: "Prix invalide." }, { status: 400 });
      }
      data.price = parsedPrice;
    }

    if (body.imageUrl !== undefined) {
      data.imageUrl =
        typeof body.imageUrl === "string" && body.imageUrl.trim()
          ? body.imageUrl.trim()
          : null;
    }

    if (body.isActive !== undefined) {
      data.isActive = Boolean(body.isActive);
    }

    if (body.sortOrder !== undefined) {
      const parsedOrder = Number(body.sortOrder);
      if (Number.isInteger(parsedOrder)) {
        data.sortOrder = parsedOrder;
      }
    }

    const updated = await prisma.addon.update({
      where: { id },
      data,
    });

    revalidatePath("/commander");
    revalidatePath("/admin/options");

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Failed to update addon:", error);
    return NextResponse.json({ error: "Erreur lors de la mise à jour." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id } = await params;
    await prisma.addon.delete({ where: { id } });
    revalidatePath("/commander");
    revalidatePath("/admin/options");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete addon:", error);
    return NextResponse.json({ error: "Erreur lors de la suppression." }, { status: 500 });
  }
}
