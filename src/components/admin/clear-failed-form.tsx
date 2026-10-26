"use client";

import { PendingButton } from "@/components/pending-button";

/** "Clear failed" on the dashboard's Email health card; asks before deleting the entries. */
export function ClearFailedForm({
  tournamentId,
  action,
}: {
  tournamentId: string | null;
  action: (formData: FormData) => Promise<void>;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        const scope = tournamentId ? "this tournament" : "all tournaments";
        if (!window.confirm(`Delete every failed-email log entry for ${scope}?`))
          e.preventDefault();
      }}
      className="mt-3"
    >
      <input type="hidden" name="tournamentId" value={tournamentId ?? ""} />
      <PendingButton
        type="submit"
        className="text-xs font-semibold text-red-700 hover:underline disabled:opacity-60"
      >
        Clear failed
      </PendingButton>
    </form>
  );
}
