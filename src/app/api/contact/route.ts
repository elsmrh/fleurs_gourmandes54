import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { resend, FROM_EMAIL } from "@/lib/resend";
import { ContactEmail } from "@/emails/ContactEmail";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Rate-limit : 5 messages de contact maximum par tranche de 10 minutes par IP
const CONTACT_MAX_ATTEMPTS = 5;
const CONTACT_WINDOW_MS = 10 * 60 * 1000;

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Veuillez indiquer votre nom complet (2 caractères minimum).")
    .max(120, "Le nom est trop long."),
  email: z
    .string()
    .trim()
    .email("Veuillez saisir une adresse e-mail valide.")
    .max(160, "L'adresse e-mail est trop longue."),
  phone: z
    .string()
    .trim()
    .max(40, "Le numéro de téléphone est trop long.")
    .optional()
    .or(z.literal("")),
  subject: z
    .string()
    .trim()
    .min(1, "Veuillez choisir un sujet.")
    .max(160, "Le sujet est trop long."),
  message: z
    .string()
    .trim()
    .min(5, "Votre message doit contenir au moins 5 caractères.")
    .max(4000, "Votre message est trop long (4000 caractères maximum)."),
  website: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json();

    // 1. Honeypot invisible anti-spam : succès silencieux sans rien enregistrer
    const honeypot = typeof rawBody?.website === "string" ? rawBody.website.trim() : "";
    if (honeypot.length > 0) {
      return NextResponse.json(
        { success: true, message: "Votre message a bien été envoyé !" },
        { status: 200 }
      );
    }

    // 2. Rate-limiting par IP
    const ip = getClientIp(request.headers);
    const rate = checkRateLimit(`contact:${ip}`, CONTACT_MAX_ATTEMPTS, CONTACT_WINDOW_MS);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Vous avez envoyé trop de messages récemment. Merci de patienter quelques minutes avant de réessayer.",
        },
        { status: 429 }
      );
    }

    // 3. Validation stricte serveur
    const data = contactSchema.parse(rawBody);

    // 4. Enregistrement en base de données (prioritaire et indépendant de l'e-mail)
    const created = await prisma.contactMessage.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone ? data.phone : null,
        subject: data.subject,
        message: data.message,
        status: "NEW",
      },
    });

    // 5. Envoi d'e-mail de notification dans un try/catch isolé (non-bloquant)
    const adminEmail = process.env.ADMIN_EMAIL || "contact@fleurs-gourmandes54.fr";
    try {
      await resend.emails.send({
        from: FROM_EMAIL,
        to: adminEmail,
        replyTo: data.email,
        subject: `Nouveau message de contact : ${data.subject}`,
        react: ContactEmail({
          name: data.name,
          email: data.email,
          phone: data.phone || undefined,
          subject: data.subject,
          message: data.message,
        }),
      });
    } catch (emailErr) {
      console.error("Failed to send contact notification email (message saved in DB):", emailErr);
    }

    // 6. Invalidation cache admin
    revalidatePath("/admin");
    revalidatePath("/admin/messages");

    return NextResponse.json(
      {
        success: true,
        id: created.id,
        message: "Votre message a bien été envoyé !",
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: error.errors[0]?.message || "Veuillez vérifier les champs saisis.",
          errors: error.errors,
        },
        { status: 400 }
      );
    }
    console.error("Contact API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Une erreur est survenue lors de l'envoi de votre message.",
      },
      { status: 500 }
    );
  }
}
