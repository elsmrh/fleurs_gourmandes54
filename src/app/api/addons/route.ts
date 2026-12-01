import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

// GET /api/addons — Retourne les extras actifs (public) ou tous les extras si admin (?all=true)
export async function GET(request: NextRequest) {
  try {
    const includeAll = request.nextUrl.searchParams.get("all") === "true";
    let onlyActive = true;

    if (includeAll) {
      const session = await auth();
      if (session) onlyActive = false;
    }

    const addonDelegate = (prisma as unknown as { addon?: typeof prisma.addon }).addon;
    if (!addonDelegate || typeof addonDelegate.findMany !== "function") {
      console.error("Prisma client missing `addon` delegate — restart dev server after prisma generate.");
      return NextResponse.json([]);
    }

    const addons = await addonDelegate.findMany({
      where: onlyActive ? { isActive: true } : undefined,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    return NextResponse.json(addons);
  } catch (error) {
    console.error("Failed to fetch addons:", error);
    return NextResponse.json([]);
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      return NextResponse.json({ error: "Le nom de l'option est requis." }, { status: 400 });
    }

    const parsedPrice = Number(body.price);
    const price = Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 0;

    const count = await prisma.addon.count();
    const parsedOrder = Number(body.sortOrder);
    const sortOrder = Number.isInteger(parsedOrder) ? parsedOrder : count;

    const addon = await prisma.addon.create({
      data: {
        name,
        description:
          typeof body.description === "string" && body.description.trim()
            ? body.description.trim()
            : null,
        price,
        imageUrl:
          typeof body.imageUrl === "string" && body.imageUrl.trim()
            ? body.imageUrl.trim()
            : null,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        sortOrder,
      },
    });

    revalidatePath("/commander");
    revalidatePath("/admin/options");

    return NextResponse.json(addon, { status: 201 });
  } catch (error) {
    console.error("Failed to create addon:", error);
    return NextResponse.json({ error: "Erreur lors de la création de l'option." }, { status: 500 });
  }
}
