"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { AuthError, requireAdmin, requireAuth } from "@/lib/auth";
import {
  fail,
  formatZodError,
  ok,
  type ActionResult,
} from "@/lib/action-result";
import {
  markMessagesReadSchema,
  sendMessageSchema,
  uuidSchema,
  type MarkMessagesReadInput,
  type SendMessageInput,
} from "@/lib/validations";

export interface SerializedMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderRole: "CLIENT" | "SELLER" | "ADMIN";
  senderName: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export interface ChatThreadSummary {
  roomId: string;
  clientName: string;
  clientEmail: string;
  lastMessage: string;
  lastMessageRole: "CLIENT" | "SELLER" | "ADMIN";
  lastMessageAt: string;
  unreadCount: number;
}

export async function getChatMessagesAction(
  roomId: string,
): Promise<ActionResult<SerializedMessage[]>> {
  const parsedRoom = uuidSchema.safeParse(roomId);
  if (!parsedRoom.success) {
    return formatZodError(parsedRoom.error);
  }

  try {
    const user = await requireAuth();

    if (user.role !== "ADMIN" && parsedRoom.data !== user.id) {
      return fail("Anda tidak memiliki akses ke ruang chat ini.");
    }

    const messages = await db.message.findMany({
      where: { roomId: parsedRoom.data },
      include: {
        sender: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: "asc" },
      take: 200,
    });

    return ok(
      messages.map((msg) => ({
        id: msg.id,
        roomId: msg.roomId,
        senderId: msg.senderId,
        senderRole: msg.senderRole,
        senderName: msg.sender.name,
        content: msg.content,
        isRead: msg.isRead,
        createdAt: msg.createdAt.toISOString(),
      })),
    );
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[getChatMessagesAction]", err);
    return fail("Gagal memuat riwayat chat.");
  }
}

export async function sendMessageAction(
  input: SendMessageInput,
): Promise<ActionResult<SerializedMessage>> {
  const parsed = sendMessageSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  try {
    const user = await requireAuth();
    const { roomId, content } = parsed.data;

    if (user.role !== "ADMIN" && roomId !== user.id) {
      return fail("Anda hanya dapat mengirim pesan di ruang chat Anda sendiri.");
    }

    if (user.role === "ADMIN") {
      const targetClient = await db.user.findUnique({
        where: { id: roomId },
        select: { id: true },
      });
      if (!targetClient) {
        return fail("Pelanggan tidak ditemukan.");
      }
    }

    const created = await db.message.create({
      data: {
        roomId,
        senderId: user.id,
        senderRole: user.role,
        content,
        isRead: false,
      },
      include: {
        sender: {
          select: { name: true },
        },
      },
    });

    revalidatePath("/admin/chat");

    return ok({
      id: created.id,
      roomId: created.roomId,
      senderId: created.senderId,
      senderRole: created.senderRole,
      senderName: created.sender.name,
      content: created.content,
      isRead: created.isRead,
      createdAt: created.createdAt.toISOString(),
    });
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[sendMessageAction]", err);
    return fail("Gagal mengirim pesan.");
  }
}

export async function markMessagesReadAction(
  input: MarkMessagesReadInput,
): Promise<ActionResult<{ updatedCount: number }>> {
  const parsed = markMessagesReadSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  try {
    const user = await requireAuth();
    const { roomId } = parsed.data;

    if (user.role !== "ADMIN" && roomId !== user.id) {
      return fail("Anda tidak memiliki akses ke ruang chat ini.");
    }

    const oppositeRole = user.role === "ADMIN" ? "CLIENT" : "ADMIN";
    const result = await db.message.updateMany({
      where: {
        roomId,
        senderRole: oppositeRole,
        isRead: false,
      },
      data: { isRead: true },
    });

    revalidatePath("/admin/chat");
    return ok({ updatedCount: result.count });
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[markMessagesReadAction]", err);
    return fail("Gagal memperbarui status baca pesan.");
  }
}

export async function getAdminChatInboxAction(): Promise<
  ActionResult<ChatThreadSummary[]>
> {
  try {
    await requireAdmin();

    const latestMessages = await db.message.findMany({
      include: {
        room: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const threadMap = new Map<string, ChatThreadSummary>();

    for (const msg of latestMessages) {
      const existing = threadMap.get(msg.roomId);
      if (!existing) {
        threadMap.set(msg.roomId, {
          roomId: msg.roomId,
          clientName: msg.room.name,
          clientEmail: msg.room.email,
          lastMessage: msg.content,
          lastMessageRole: msg.senderRole,
          lastMessageAt: msg.createdAt.toISOString(),
          unreadCount: msg.senderRole === "CLIENT" && !msg.isRead ? 1 : 0,
        });
      } else if (msg.senderRole === "CLIENT" && !msg.isRead) {
        existing.unreadCount += 1;
      }
    }

    return ok(Array.from(threadMap.values()));
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[getAdminChatInboxAction]", err);
    return fail("Gagal memuat inbox chat admin.");
  }
}
