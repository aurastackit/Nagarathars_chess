import { prisma } from "@/lib/prisma";

export type AdminAction =
  | "tournament.create"
  | "tournament.update"
  | "tournament.publish"
  | "tournament.unpublish"
  | "tournament.delete"
  | "registration.confirm"
  | "registration.reject"
  | "registration.changes"
  | "registration.reopen"
  | "registration.withdraw"
  | "registration.delete"
  | "registration.notes"
  | "class.create"
  | "class.update"
  | "auth.login_failed"
  | "auth.login_success"
  | "auth.logout"
  | "registration.bulk"
  | "email.test"
  | "alert.registration"
  | "storage.cleanup"
  | "retention.age_proofs"
  | "admin_user.create"
  | "admin_user.delete"
  | "message.handled"
  | "message.delete"
  | "email.clear_failed";

/** Records an admin action. Never throws — a logging failure shouldn't block the action itself. */
export async function logAdminAction(params: {
  actorEmail: string;
  action: AdminAction;
  targetType:
    | "Tournament"
    | "Registration"
    | "ClassProgram"
    | "AdminLogin"
    | "Email"
    | "AdminUser"
    | "ContactMessage";
  targetId: string;
  summary: string;
}) {
  try {
    await prisma.adminActivityLog.create({ data: params });
  } catch (err) {
    console.error("[audit-log] failed to record admin action", params.action, err);
  }
}
