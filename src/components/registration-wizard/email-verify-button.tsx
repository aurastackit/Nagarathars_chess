"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";
import type { RegistrationWizardValues } from "@/lib/registration-schema";
import { Button, Input, Label } from "@/components/ui";
import { Modal } from "@/components/modal";
import { HONEYPOT_FIELD } from "@/lib/honeypot";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The first form field after `el` on the page (outside any dialog), e.g. Phone after Email. */
function nextFieldAfter(el: HTMLElement | null) {
  if (!el) return null;
  const fields = document.querySelectorAll<HTMLElement>(
    "input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled])"
  );
  return (
    [...fields].find(
      (f) =>
        !el.contains(f) &&
        !f.closest("[role=dialog]") &&
        Boolean(el.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING)
    ) ?? null
  );
}

/**
 * Sits next to the registration wizard's Email field. Sends and checks an
 * emailed one-time code via the same OTP endpoints used elsewhere, but never
 * creates a session — it only marks the email as verified so the register
 * API will accept the submission (see EMAIL_VERIFICATION_VALIDITY_MS).
 */
export function EmailVerifyButton({
  verifiedEmail,
  onVerified,
  tournamentSlug,
}: {
  verifiedEmail: string | null;
  onVerified: (email: string | null) => void;
  tournamentSlug?: string;
}) {
  const { watch } = useFormContext<RegistrationWizardValues>();
  const email = (watch("email") ?? "").trim();
  const isValidEmail = EMAIL_REGEX.test(email);
  const isVerified = verifiedEmail !== null && verifiedEmail === email.toLowerCase();

  const [modalOpen, setModalOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Set when this email already has an approved registration in the tournament.
  const [approved, setApproved] = useState<{ registrationNo: string | null } | null>(null);

  // The Verify button disables itself while a code is sent, so the dialog can't hand
  // focus back to it: it's put back here once the dialog has closed and the button
  // is enabled again (or on the next field, once the email is verified).
  const wrapRef = useRef<HTMLDivElement>(null);
  const verifyRef = useRef<HTMLButtonElement>(null);
  const focusAfterClose = useRef<HTMLElement | "verify" | null>(null);
  useEffect(() => {
    if (modalOpen || approved || sending || !focusAfterClose.current) return;
    const target =
      focusAfterClose.current === "verify" ? verifyRef.current : focusAfterClose.current;
    focusAfterClose.current = null;
    // After the dialog's own clean-up has run.
    requestAnimationFrame(() => target?.focus());
  }, [modalOpen, approved, sending]);

  function closeDialog() {
    focusAfterClose.current = "verify";
    setModalOpen(false);
  }

  async function handleSendCode() {
    setError(null);
    setSending(true);
    try {
      if (tournamentSlug) {
        const check = await fetch(`/api/tournaments/${tournamentSlug}/email-check`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        }).catch(() => null);
        const found = check?.ok ? await check.json().catch(() => null) : null;
        if (found?.alreadyConfirmed) {
          // No code is sent: this player is already in.
          setApproved({ registrationNo: found.registrationNo ?? null });
          return;
        }
      }
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, [HONEYPOT_FIELD]: "" }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? "Could not send code. Please try again.");
        return;
      }
      setCode("");
      setModalOpen(true);
    } finally {
      setSending(false);
    }
  }

  async function handleVerifyCode(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setVerifying(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? "Invalid or expired code");
        return;
      }
      // Verified: the button gives way to "✓ Verified", so focus moves on to the next field.
      focusAfterClose.current = nextFieldAfter(wrapRef.current) ?? "verify";
      onVerified(email.toLowerCase());
      setModalOpen(false);
    } finally {
      setVerifying(false);
    }
  }

  if (isVerified) {
    return (
      <span className="inline-flex flex-none items-center gap-1 text-sm font-medium text-green-700">
        ✓ Verified
      </span>
    );
  }

  return (
    <div ref={wrapRef} className="flex flex-none flex-col items-start gap-1">
      <button
        ref={verifyRef}
        type="button"
        disabled={!isValidEmail || sending}
        onClick={handleSendCode}
        className="inline-flex flex-none items-center rounded-md border border-charcoal px-3 py-2 text-xs font-semibold text-charcoal transition-colors hover:bg-charcoal hover:text-background disabled:cursor-not-allowed disabled:opacity-40"
      >
        {sending ? "Sending…" : "Verify"}
      </button>
      {!modalOpen && error && <p className="text-xs text-red-600">{error}</p>}

      {approved && (
        <Modal title="Already approved" onClose={() => setApproved(null)}>
          <p className="text-sm text-foreground">
            This player is already approved for this tournament, so the same email can&apos;t be
            used to register again.
          </p>
          <dl className="mt-4 space-y-2 rounded-md bg-background p-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Registration no.</dt>
              <dd className="font-mono font-semibold">{approved.registrationNo ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Email</dt>
              <dd className="break-all font-semibold">{email}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-muted">
            To see or change your registration, use &ldquo;Manage your registration&rdquo;. To
            register someone else, use a different email.
          </p>
          <Button type="button" className="mt-4 w-full" onClick={() => setApproved(null)}>
            OK
          </Button>
        </Modal>
      )}

      {modalOpen && (
        <Modal title="Verify your email" onClose={closeDialog}>
          <p className="text-sm text-muted">
            Enter the 6-digit code we sent to <strong>{email}</strong>.
          </p>
          <form onSubmit={handleVerifyCode} className="mt-4 space-y-4">
            <div>
              <Label htmlFor="otp-code">6-digit code</Label>
              <Input
                id="otp-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={verifying} loading={verifying} className="w-full">
              {verifying ? "Verifying…" : "Verify"}
            </Button>
            <button
              type="button"
              onClick={handleSendCode}
              disabled={sending}
              className="w-full text-center text-xs text-muted underline disabled:cursor-not-allowed disabled:opacity-40"
            >
              {sending ? "Resending…" : "Resend code"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
