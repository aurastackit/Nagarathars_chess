import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui";
import { requireSuperAdminPage } from "@/lib/require-admin";
import { formatDateTimeIST } from "@/lib/format";
import { CreateAdminForm } from "@/components/admin/create-admin-form";
import { ConfirmSubmitButton } from "@/components/admin/confirm-submit-button";
import { createAdminUser, deleteAdminUser } from "./actions";

export const dynamic = "force-dynamic";

/** Super user only: create admins (email + password) and delete them. */
export default async function AdminUsersPage() {
  await requireSuperAdminPage();

  // Until the AdminUser table exists in the database (the deploy creates it), show a note instead of failing.
  let admins: Awaited<ReturnType<typeof prisma.adminUser.findMany>> = [];
  let tableMissing = false;
  try {
    admins = await prisma.adminUser.findMany({ orderBy: { createdAt: "desc" } });
  } catch (err) {
    console.error("[admin-users] could not list admins", err);
    tableMissing = true;
  }

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <div>
        <h1 className="h2 text-charcoal">Admins</h1>
        <p className="mt-1 text-sm text-foreground/70">
          Only you, the super user, can see this page. An admin can do everything else in the admin
          area, but cannot create or delete other admins.
        </p>
      </div>

      <Card padding="md">
        <h2 className="h3 text-charcoal">Create an admin</h2>
        <div className="mt-4">
          <CreateAdminForm action={createAdminUser} />
        </div>
      </Card>

      <Card padding="md">
        <h2 className="h3 text-charcoal">Current admins ({admins.length})</h2>
        {tableMissing && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            Admins can&apos;t be loaded yet: the database hasn&apos;t been updated for this feature.
            Deploy the latest version, then reload.
          </p>
        )}
        {!tableMissing && admins.length === 0 && (
          <p className="mt-3 text-sm text-foreground/70">No admins yet. Create one above.</p>
        )}
        {admins.length > 0 && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-foreground/60">
                <tr>
                  <th className="py-2 pr-4 font-medium">Email</th>
                  <th className="py-2 pr-4 font-medium">Created</th>
                  <th className="py-2 font-medium">
                    <span className="sr-only">Delete</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {admins.map((a) => (
                  <tr key={a.id} className="border-t border-border">
                    <td className="py-3 pr-4 font-medium text-charcoal">{a.email}</td>
                    <td className="py-3 pr-4 text-foreground/70">
                      {formatDateTimeIST(a.createdAt)}
                    </td>
                    <td className="py-3 text-right">
                      <form action={deleteAdminUser}>
                        <input type="hidden" name="id" value={a.id} />
                        <ConfirmSubmitButton
                          message={`Delete the admin ${a.email}? Their password is removed and they are signed out straight away.`}
                          className="rounded-md border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          Delete
                        </ConfirmSubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </main>
  );
}
