import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { Card, EmptyState } from "@/components/ui";
import { requireAdminPage } from "@/lib/require-admin";
import { formatDateTimeIST } from "@/lib/format";
import { HANDLED_MESSAGE_TTL_HOURS } from "@/lib/housekeeping";
import { ExportLinks } from "@/components/admin/export-links";
import { MessageActions } from "@/components/admin/message-actions";
import { deleteMessage, markMessageHandled } from "./actions";

export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "open", label: "Open" },
  { value: "handled", label: "Handled" },
  { value: "all", label: "All" },
] as const;
type Filter = (typeof FILTERS)[number]["value"];

const WHERE: Record<Filter, Prisma.ContactMessageWhereInput> = {
  open: { handledAt: null },
  handled: { handledAt: { not: null } },
  all: {},
};

/**
 * Inbox for the public contact form. Open messages first by default; marking
 * one handled records who and when, and the daily housekeeping deletes it
 * 48 h later. Open messages are never deleted automatically.
 */
export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  await requireAdminPage();
  const { show } = await searchParams;
  const filter: Filter = FILTERS.some((f) => f.value === show) ? (show as Filter) : "open";
  const [messages, openCount, handledCount] = await Promise.all([
    prisma.contactMessage.findMany({ where: WHERE[filter], orderBy: { createdAt: "desc" } }),
    prisma.contactMessage.count({ where: WHERE.open }),
    prisma.contactMessage.count({ where: WHERE.handled }),
  ]);
  const counts: Record<Filter, number> = {
    open: openCount,
    handled: handledCount,
    all: openCount + handledCount,
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">Messages</h1>
          <p className="mt-1 text-sm text-foreground/60">
            From the contact form, newest first. Reply from your own email, then mark it handled —
            handled messages are deleted automatically after {HANDLED_MESSAGE_TTL_HOURS} hours.
          </p>
        </div>
        {counts.all > 0 && (
          <ExportLinks csv="/admin/messages/messages.csv" xlsx="/admin/messages/messages.xlsx" />
        )}
      </div>

      <nav aria-label="Show" className="mt-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={f.value === "open" ? "/admin/messages" : `/admin/messages?show=${f.value}`}
            aria-current={filter === f.value ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm font-medium ${
              filter === f.value
                ? "border-charcoal bg-charcoal text-background"
                : "border-border text-foreground/70 hover:border-charcoal hover:text-charcoal"
            }`}
          >
            {f.label} <span className="tabular-nums opacity-70">{counts[f.value]}</span>
          </Link>
        ))}
      </nav>

      {messages.length === 0 ? (
        <EmptyState
          className="mt-6"
          message={
            filter === "open"
              ? "No open messages — everything has been handled."
              : filter === "handled"
                ? "No handled messages right now."
                : "No messages from the contact form yet."
          }
        />
      ) : (
        <ul className="mt-6 space-y-4">
          {messages.map((m) => (
            <li key={m.id}>
              <Card padding="md">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-semibold text-charcoal">
                    {m.name}{" "}
                    <a
                      href={`mailto:${m.email}`}
                      className="break-all text-sm font-medium text-gold-ink hover:underline"
                    >
                      {m.email}
                    </a>
                  </p>
                  <time dateTime={m.createdAt.toISOString()} className="text-xs text-foreground/50">
                    {formatDateTimeIST(m.createdAt)}
                  </time>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm text-foreground/80">
                  {m.message}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <p className="text-xs text-foreground/60">
                    {m.handledAt ? (
                      <>
                        Handled by {m.handledBy ?? "an admin"} on {formatDateTimeIST(m.handledAt)}{" "}
                        IST · deleted automatically{" "}
                        {formatDateTimeIST(
                          new Date(m.handledAt.getTime() + HANDLED_MESSAGE_TTL_HOURS * 3_600_000)
                        )}{" "}
                        IST or after
                      </>
                    ) : (
                      "Open"
                    )}
                  </p>
                  <MessageActions
                    id={m.id}
                    from={m.name}
                    handled={Boolean(m.handledAt)}
                    markHandled={markMessageHandled}
                    remove={deleteMessage}
                  />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
