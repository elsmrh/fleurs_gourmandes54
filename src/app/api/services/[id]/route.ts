import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

const UPSELL_SELECT = {
  id: true,
  name: true,
  description: true,
  price: true,
  imageUrl: true,
  badge: true,
  active: true,
} as const;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    try {
      const service = await prisma.service.findUnique({
        where: { id },
        include: {
          upsellService: {
            select: UPSELL_SELECT,
          },
        },
      });
      if (!service) return NextResponse.json({ error: "Not found" }, { status: 404 });

      return NextResponse.json({
        ...service,
        upsellService:
          service.upsellService &&
          service.upsellService.active &&
          service.upsellService.id !== service.id
            ? service.upsellService
            : null,
      });
    } catch (upsellErr) {
      console.error(`Failed to fetch service ${id} with upsellService, falling back:`, upsellErr);
      const fallback = await prisma.service.findUnique({ where: { id } });
      if (!fallback) return NextResponse.json({ error: "Not found" }, { status: 404 });
      return NextResponse.json({ ...fallback, upsellService: null });
    }
  } catch (error) {
    console.error(`Failed to fetch service ${id}:`, error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();

  let sanitizedUpsellId: string | null | undefined = undefined;
  if (body.upsellServiceId !== undefined) {
    const rawId = typeof body.upsellServiceId === "string" ? body.upsellServiceId.trim() : "";
    // Interdire l'auto-référence sur la même prestation
    sanitizedUpsellId = rawId && rawId !== id ? rawId : null;
  }

  const service = await prisma.service.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.description !== undefined ? { description: body.description || null } : {}),
      ...(body.price !== undefined ? { price: Number(body.price) || 0 } : {}),
      ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl || null } : {}),
      ...(body.badge !== undefined ? { badge: body.badge || null } : {}),
      ...(body.active !== undefined ? { active: Boolean(body.active) } : {}),
      ...(sanitizedUpsellId !== undefined ? { upsellServiceId: sanitizedUpsellId } : {}),
      ...(body.upsellTagline !== undefined
        ? {
            upsellTagline:
              typeof body.upsellTagline === "string" && body.upsellTagline.trim()
                ? body.upsellTagline.trim()
                : null,
          }
        : {}),
    },
    include: {
      upsellService: {
        select: UPSELL_SELECT,
      },
    },
  });

  revalidatePath("/commander");
  revalidatePath("/prestations");
  revalidatePath("/admin/services");

  return NextResponse.json(service);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await prisma.service.delete({ where: { id } });

  revalidatePath("/commander");
  revalidatePath("/prestations");
  revalidatePath("/admin/services");

  return NextResponse.json({ success: true });
}
