"use client";

import { PendingButton } from "@/components/pending-button";
import { buttonClasses } from "@/components/ui";

type FormAction = (formData: FormData) => Promise<void>;

/** "Mark as handled" (open messages only) and "Delete" (asks first) for one contact message. */
export function MessageActions({
  id,
  from,
  handled,
  markHandled,
  remove,
}: {
  id: string;
  from: string;
  handled: boolean;
  markHandled: FormAction;
  remove: FormAction;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!handled && (
        <form action={markHandled}>
          <input type="hidden" name="id" value={id} />
          <PendingButton type="submit" className={buttonClasses("outline", "sm")}>
            Mark as handled
          </PendingButton>
        </form>
      )}
      <form
        action={remove}
        onSubmit={(e) => {
          if (!window.confirm(`Delete the message from ${from} for good?`)) e.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={id} />
        <PendingButton
          type="submit"
          className="px-2 py-1 text-xs font-semibold text-red-700 hover:underline disabled:opacity-60"
        >
          Delete
        </PendingButton>
      </form>
    </div>
  );
}
