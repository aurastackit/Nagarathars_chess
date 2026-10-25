"use client";

import { useActionState } from "react";
import { Button, Input, Label } from "@/components/ui";
import type { CreateAdminResult } from "@/app/admin/users/actions";

type Action = (state: CreateAdminResult, formData: FormData) => Promise<CreateAdminResult>;

/** Email and password for a new admin, and the button that creates them. */
export function CreateAdminForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2" autoComplete="off">
      <div>
        <Label htmlFor="new-admin-email">Email (the admin signs in with this)</Label>
        <Input
          id="new-admin-email"
          name="email"
          type="email"
          required
          maxLength={120}
          autoComplete="off"
        />
      </div>
      <div>
        <Label htmlFor="new-admin-password">Password (at least 8 characters)</Label>
        <Input
          id="new-admin-password"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={100}
          autoComplete="new-password"
        />
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending} loading={pending}>
          {pending ? "Creating…" : "Create admin"}
        </Button>
        {state?.message && (
          <p role="status" className={`text-sm ${state.ok ? "text-green-800" : "text-red-700"}`}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
