import { prisma } from "@/lib/prisma"
import MessagesManager, { type AdminContactMessage } from "@/components/admin/MessagesManager"

export const dynamic = "force-dynamic"

export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>
}) {
  const params = await searchParams
  const initialSelectedId = params?.id || null

  let initialMessages: AdminContactMessage[] = []
  try {
    const rows = await prisma.contactMessage.findMany({
      orderBy: { createdAt: "desc" },
    })
    initialMessages = rows.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      phone: m.phone,
      subject: m.subject,
      message: m.message,
      status: m.status as AdminContactMessage["status"],
      adminNote: m.adminNote,
      createdAt: m.createdAt.toISOString(),
      updatedAt: m.updatedAt.toISOString(),
    }))
  } catch (err) {
    console.error("[/admin/messages] Failed to load messages:", err)
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      <MessagesManager
        initialMessages={initialMessages}
        initialSelectedId={initialSelectedId}
      />
    </div>
  )
}
