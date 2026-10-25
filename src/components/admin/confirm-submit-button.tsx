"use client";

import type { ReactNode } from "react";
import { PendingButton } from "@/components/pending-button";

/** A submit button that asks first; cancelling stops the form from submitting. */
export function ConfirmSubmitButton({
  message,
  className,
  children,
}: {
  message: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <PendingButton
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </PendingButton>
  );
}
