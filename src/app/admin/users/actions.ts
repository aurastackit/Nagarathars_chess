"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/audit-log";
import { hashPassword, normalizeAdminEmail } from "@/lib/admin-users";
import { getAdminSession, isSuperAdmin } from "@/lib/require-admin";

export type CreateAdminResult = { ok: boolean; message: string } | null;

const createSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(120, "Email is too long"),
  password: z
    .string()
    .min(8, "The password must be at least 8 characters")
    .max(100, "The password is too long"),
});

/** Super user only: creates an admin who signs in with this email and password. */
export async function createAdminUser(
  _state: CreateAdminResult,
  formData: FormData
): Promise<CreateAdminResult> {
  const session = await getAdminSession();
  if (!session || !isSuperAdmin(session)) {
    return { ok: false, message: "Only the super user can create admins." };
  }
  const parsed = createSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the details." };
  }
  const email = normalizeAdminEmail(parsed.data.email);
  if (email === normalizeAdminEmail(process.env.ADMIN_EMAIL ?? "")) {
    return { ok: false, message: "That email is the super user's. Use a different one." };
  }
  try {
    await prisma.adminUser.create({
      data: {
        email,
        passwordHash: await hashPassword(parsed.data.password),
        createdBy: session.user?.email ?? "super user",
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, message: "An admin with that email already exists." };
    }
    console.error("[admin-users] create failed", err);
    return { ok: false, message: "Could not create the admin. Please try again." };
  }
  await logAdminAction({
    actorEmail: session.user?.email ?? "super user",
    action: "admin_user.create",
    targetType: "AdminUser",
    targetId: email,
    summary: `Created the admin ${email}`,
  });
  revalidatePath("/admin/users");
  return { ok: true, message: `Admin ${email} created. They can sign in now.` };
}

/** Super user only: deletes the admin and their password; any session they have open stops working. */
export async function deleteAdminUser(formData: FormData): Promise<void> {
  const session = await getAdminSession();
  if (!session || !isSuperAdmin(session)) return;
  const id = String(formData.get("id") ?? "");
  const admin = await prisma.adminUser.findUnique({ where: { id } });
  if (!admin) return;
  await prisma.adminUser.delete({ where: { id } });
  await logAdminAction({
    actorEmail: session.user?.email ?? "super user",
    action: "admin_user.delete",
    targetType: "AdminUser",
    targetId: admin.email,
    summary: `Deleted the admin ${admin.email}`,
  });
  revalidatePath("/admin/users");
}
