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

// GET /api/services — Récupère toutes les prestations actives (public) avec leur upsell éventuel
export async function GET() {
  try {
    try {
      const services = await prisma.service.findMany({
        where: { active: true },
        orderBy: { order: "asc" },
        include: {
          upsellService: {
            select: UPSELL_SELECT,
          },
        },
      });

      // N'exposer l'upsell côté public que s'il est actif et différent de la prestation courante
      const sanitized = services.map((service) => ({
        ...service,
        upsellService:
          service.upsellService &&
          service.upsellService.active &&
          service.upsellService.id !== service.id
            ? service.upsellService
            : null,
      }));

      return NextResponse.json(sanitized);
    } catch (upsellErr) {
      // Ne jamais casser le chargement des prestations si la relation upsellService échoue
      console.error("Failed to fetch services with upsellService, falling back:", upsellErr);
      const fallbackServices = await prisma.service.findMany({
        where: { active: true },
        orderBy: { order: "asc" },
      });
      return NextResponse.json(
        fallbackServices.map((s) => ({ ...s, upsellService: null }))
      );
    }
  } catch (error) {
    console.error("Failed to fetch services:", error);
    return NextResponse.json([], { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const count = await prisma.service.count();

  const upsellServiceId =
    typeof body.upsellServiceId === "string" && body.upsellServiceId.trim()
      ? body.upsellServiceId.trim()
      : null;

  const service = await prisma.service.create({
    data: {
      name: body.name,
      description: body.description || null,
      price: Number(body.price) || 0,
      imageUrl: body.imageUrl || null,
      badge: body.badge || null,
      upsellServiceId,
      upsellTagline:
        typeof body.upsellTagline === "string" && body.upsellTagline.trim()
          ? body.upsellTagline.trim()
          : null,
      active: true,
      order: count,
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
