"use client";

import type { ButtonHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";
import { Spinner } from "@/components/spinner";

/**
 * A button that shows a spinner and disables itself while its work runs.
 *
 * - A submit button inside a form whose `action` is a server action turns busy
 *   by itself (React reports the form as pending) — no extra code needed.
 * - Anywhere else (a fetch in an onSubmit handler, a transition), pass
 *   `loading` yourself.
 *
 * It only adds the spinner and the disabling; the look comes from `className`
 * (Button in ui.tsx supplies it).
 */
export function PendingButton({
  loading,
  disabled,
  type,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  const { pending } = useFormStatus();
  const busy = loading ?? (type !== "button" && pending);
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={className}
      {...props}
    >
      {busy && <Spinner className="mr-2" />}
      {children}
    </button>
  );
}
