"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  CircleAlert,
  Clipboard,
  Copy,
  ExternalLink,
  FileText,
  KeyRound,
  Lock,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useAppData } from "@/components/providers/app-data-provider";
import { usePropertyFilter } from "@/components/providers/property-provider";
import { useToday } from "@/hooks/use-today";
import { usePagination } from "@/hooks/use-pagination";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";
import { Table, Tbody, Td, Th, Thead, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, humanize } from "@/lib/format";
import { formatDate, formatDateTime } from "@/lib/dates";
import {
  accessEligibility,
  enrichReservation,
  filterReservations,
  stayNights,
} from "@/services/selectors";

const statusTabs = [
  { value: "all", label: "All" },
  { value: "attention", label: "Needs attention" },
  { value: "upcoming", label: "Upcoming" },
  { value: "in_house", label: "In house" },
  { value: "completed", label: "Completed" },
];

function maskId(value: string): string {
  if (value.length <= 4) {
    return "••••";
  }
  return `•••• ${value.slice(-4)}`;
}

function DetailLine({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-2.5 last:border-0">
      <p className="text-xs text-muted">{label}</p>
      <div className="max-w-[65%] text-right text-xs font-medium text-ink">
        {value}
      </div>
    </div>
  );
}

export function ReservationsView({
  initialReservationId,
}: {
  initialReservationId?: string;
}) {
  const { data, ready, cancelReservation } = useAppData();
  const { selectedPropertyId } = usePropertyFilter();
  const todayValue = useToday();
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialReservationId ?? null,
  );
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    if (!initialReservationId) {
      return;
    }
    const timer = window.setTimeout(() => {
      setSelectedId(initialReservationId);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialReservationId]);

  const rows = useMemo(() => {
    const matches = filterReservations(data, {
      query,
      propertyId: selectedPropertyId,
    });
    const today = todayValue || "2000-01-01";
    const filtered = matches.filter((reservation) => {
      if (status === "attention") {
        return ["in_progress", "submitted", "under_review"].includes(
          reservation.operationalStatus,
        );
      }
      if (status === "upcoming") {
        return (
          [
            "not_started",
            "in_progress",
            "submitted",
            "under_review",
            "ready_for_arrival",
          ].includes(reservation.operationalStatus) &&
          reservation.checkOut >= today
        );
      }
      if (status === "in_house") {
        return reservation.operationalStatus === "checked_in";
      }
      if (status === "completed") {
        return reservation.operationalStatus === "checked_out";
      }
      return true;
    });
    return filtered
      .map((reservation) => enrichReservation(data, reservation))
      .filter((item) => item !== null)
      .toSorted((a, b) =>
        status === "completed"
          ? b.reservation.checkIn.localeCompare(a.reservation.checkIn)
          : a.reservation.checkIn.localeCompare(b.reservation.checkIn),
      );
  }, [data, query, selectedPropertyId, status, todayValue]);

  const pagination = usePagination(rows, {
    resetKey: `${query}|${status}|${selectedPropertyId}|${todayValue}`,
  });

  const selected = useMemo(
    () =>
      selectedId
        ? data.reservations
            .filter((reservation) => reservation.id === selectedId)
            .map((reservation) => enrichReservation(data, reservation))[0]
        : undefined,
    [data, selectedId],
  );

  const copyGuestLink = async () => {
    if (!selected) {
      return;
    }
    const url = `${window.location.origin}/check-in/${selected.reservation.token}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Guest link copied", {
        description: "The booking-token link is ready to share.",
      });
    } catch {
      toast.error("Could not copy link", {
        description: "Clipboard access is unavailable in this browser.",
      });
    }
  };

  if (!ready || !todayValue) {
    return <PageSkeleton />;
  }

  const eligibility = selected
    ? accessEligibility(data, selected.reservation, todayValue)
    : null;
  const reservationActivities = selected
    ? data.activities
        .filter((item) => item.reservationId === selected.reservation.id)
        .slice(0, 5)
    : [];
  const payment = selected
    ? data.payments.find(
        (item) => item.reservationId === selected.reservation.id,
      )
    : undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Portfolio"
        title="Reservations"
        description="Search every booking, inspect guest details, and share token-based guest links."
        actions={
          <Link
            href="/admin/check-in"
            className={buttonStyles({
              variant: "primary",
              size: "sm",
              className: "text-xs",
            })}
          >
            Check-in queue <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={status}
            onChange={setStatus}
            className="w-full lg:min-w-0 lg:flex-1"
            items={statusTabs.map((item) => ({
              ...item,
              count:
                item.value === "all"
                  ? rows.length
                  : item.value === status
                    ? rows.length
                    : undefined,
            }))}
          />
          <SearchInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search code, guest, room…"
            aria-label="Search reservations"
            className="w-full lg:w-72"
          />
        </div>
        {rows.length ? (
          <>
            <Table>
              <Thead>
                <tr>
                  <Th>Guest</Th>
                  <Th>Reservation</Th>
                  <Th>Stay</Th>
                  <Th>Payment</Th>
                  <Th>Registration</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Action</Th>
                </tr>
              </Thead>
              <Tbody>
                {pagination.items.map(
                  ({ reservation, guest, property, room, registration }) => (
                    <Tr key={reservation.id}>
                      <Td>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={guest.fullName} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-ink">
                              {guest.fullName}
                            </p>
                            <p className="truncate text-[11px] text-muted">
                              {guest.email}
                            </p>
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <p className="font-mono text-xs text-ink">
                          {reservation.code}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {property.name} · {room.name}
                        </p>
                      </Td>
                      <Td>
                        <p className="text-[13px] text-ink">
                          {formatDate(reservation.checkIn)}
                        </p>
                        <p className="text-[11px] text-muted">
                          {stayNights(reservation)} nights
                        </p>
                      </Td>
                      <Td>
                        <StatusBadge status={reservation.paymentStatus} />
                        <p className="mt-1 text-[11px] text-muted">
                          {formatCurrency(reservation.balance)} balance
                        </p>
                      </Td>
                      <Td>
                        <StatusBadge status={reservation.registrationStatus} />
                        <p className="mt-1 text-[11px] text-muted">
                          {registration?.identification.documentName
                            ? "ID submitted"
                            : "No ID document"}
                        </p>
                      </Td>
                      <Td>
                        <StatusBadge status={reservation.operationalStatus} />
                      </Td>
                      <Td className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedId(reservation.id)}
                        >
                          Inspect
                          <ExternalLink className="size-3.5" aria-hidden />
                        </Button>
                      </Td>
                    </Tr>
                  ),
                )}
              </Tbody>
            </Table>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.totalItems}
              pageSize={pagination.pageSize}
              rangeStart={pagination.rangeStart}
              rangeEnd={pagination.rangeEnd}
              onPageChange={pagination.setPage}
              onPageSizeChange={pagination.setPageSize}
              label="Reservation pagination"
            />
          </>
        ) : (
          <EmptyState
            icon={<Search className="size-4" aria-hidden />}
            title="No reservations match"
            description="Adjust the filters or search for a different booking reference or guest."
          />
        )}
      </Card>

      <Dialog
        open={Boolean(selected)}
        onClose={() => {
          setSelectedId(null);
          setConfirmCancel(false);
        }}
        title={
          selected
            ? `${selected.reservation.code} · ${selected.guest.fullName}`
            : "Reservation"
        }
        description={
          selected
            ? `${selected.property.name} · ${selected.room.name}`
            : undefined
        }
        size="lg"
        footer={
          selected ? (
            <>
              <Button variant="ghost" size="sm" onClick={copyGuestLink}>
                <Copy className="size-3.5" aria-hidden />
                Copy guest link
              </Button>
              <Link
                href={`/check-in/${selected.reservation.token}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonStyles({ size: "sm" })}
              >
                Guest view <ExternalLink className="size-3.5" aria-hidden />
              </Link>
              {selected.reservation.confirmationToken ? (
                <Link
                  href={`/booking/confirmation/${selected.reservation.confirmationToken}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonStyles({ size: "sm" })}
                >
                  Confirmation
                  <ExternalLink className="size-3.5" aria-hidden />
                </Link>
              ) : null}
              {!["cancelled", "checked_out", "expired"].includes(
                selected.reservation.operationalStatus,
              ) ? (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setConfirmCancel(true)}
                >
                  Cancel booking
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.reservation.operationalStatus} />
              <StatusBadge status={selected.reservation.lifecycleStatus} />
              <Badge tone="primary">
                Registration:{" "}
                {selected.reservation.registrationStatus.replaceAll("_", " ")}
              </Badge>
              <Badge
                tone={
                  selected.reservation.accessReleasedAt ? "success" : "neutral"
                }
              >
                {selected.reservation.accessReleasedAt
                  ? "Access unlocked"
                  : "Access locked"}
              </Badge>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <section className="rounded-card border border-line bg-canvas/40 p-4">
                <h3 className="mb-1 flex items-center gap-2 text-xs font-semibold text-ink">
                  <UserRound className="size-3.5 text-primary" aria-hidden />
                  Guest
                </h3>
                <DetailLine
                  label="Primary"
                  value={
                    selected.registration?.primaryGuest.fullName ??
                    selected.guest.fullName
                  }
                />
                <DetailLine
                  label="Contact"
                  value={
                    selected.registration?.primaryGuest.phone ??
                    selected.guest.phone
                  }
                />
                <DetailLine
                  label="Email"
                  value={
                    selected.registration?.primaryGuest.email ??
                    selected.guest.email
                  }
                />
                <DetailLine
                  label="ID on file"
                  value={
                    selected.registration?.identification.documentName
                      ? `${selected.registration.identification.type} · ${maskId(selected.registration.identification.number)}`
                      : "Not submitted"
                  }
                />
              </section>
              <section className="rounded-card border border-line bg-canvas/40 p-4">
                <h3 className="mb-1 flex items-center gap-2 text-xs font-semibold text-ink">
                  <CalendarDays className="size-3.5 text-primary" aria-hidden />
                  Stay
                </h3>
                <DetailLine
                  label="Dates"
                  value={`${formatDate(selected.reservation.checkIn)} → ${formatDate(selected.reservation.checkOut)}`}
                />
                <DetailLine
                  label="Nights"
                  value={stayNights(selected.reservation)}
                />
                <DetailLine
                  label="Party"
                  value={`${selected.reservation.adults} adults · ${selected.reservation.children} children`}
                />
                <DetailLine
                  label="Total"
                  value={formatCurrency(selected.reservation.totalAmount)}
                />
                <DetailLine
                  label="Balance"
                  value={formatCurrency(selected.reservation.balance)}
                />
              </section>
            </div>

            <section className="rounded-card border border-line p-4">
              <h3 className="mb-1 flex items-center gap-2 text-xs font-semibold text-ink">
                <Clipboard className="size-3.5 text-primary" aria-hidden />
                Payment & registration
              </h3>
              <DetailLine
                label="Payment"
                value={
                  payment
                    ? `${humanize(payment.method)} · ${formatCurrency(payment.amount)} · ${payment.reference}`
                    : "No payment record"
                }
              />
              <DetailLine
                label="Paid at"
                value={payment ? formatDateTime(payment.paidAt) : "—"}
              />
              <DetailLine
                label="Form status"
                value={humanize(selected.reservation.registrationStatus)}
              />
              <DetailLine
                label="Lifecycle"
                value={humanize(selected.reservation.lifecycleStatus)}
              />
              {selected.reservation.pricingSnapshot ? (
                <DetailLine
                  label="Pricing snapshot"
                  value={`${selected.reservation.pricingSnapshot.nights} nights · ${formatCurrency(selected.reservation.pricingSnapshot.total)} total · ${formatCurrency(selected.reservation.pricingSnapshot.dueNow)} due now`}
                />
              ) : null}
              {selected.reservation.confirmationToken ? (
                <DetailLine
                  label="Confirmation"
                  value={
                    <Link
                      href={`/booking/confirmation/${selected.reservation.confirmationToken}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      Open customer view
                    </Link>
                  }
                />
              ) : null}
              {selected.reservation.additionalGuests.length ? (
                <DetailLine
                  label="Additional guests"
                  value={selected.reservation.additionalGuests.join(", ")}
                />
              ) : null}
              {selected.reservation.specialRequests ? (
                <DetailLine
                  label="Special requests"
                  value={selected.reservation.specialRequests}
                />
              ) : null}
            </section>

            <section className="rounded-card border border-line p-4">
              <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold text-ink">
                {selected.reservation.accessReleasedAt ? (
                  <KeyRound className="size-3.5 text-success" aria-hidden />
                ) : (
                  <Lock className="size-3.5 text-muted" aria-hidden />
                )}
                Manual access
              </h3>
              {selected.reservation.accessReleasedAt ? (
                <ul className="space-y-2">
                  {selected.property.accessInstructions.map((instruction) => (
                    <li
                      key={instruction.id}
                      className="rounded-control bg-canvas/60 px-3 py-2 text-xs leading-5 text-muted"
                    >
                      <span className="font-medium text-ink">
                        {instruction.label}:
                      </span>{" "}
                      {instruction.details}
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="space-y-1.5 text-xs leading-5 text-muted">
                  {eligibility?.reasons.map((reason) => (
                    <li key={reason}>• {reason}</li>
                  ))}
                </ul>
              )}
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
                <ShieldCheck className="size-3.5 text-success" aria-hidden />
                Frontend checks never replace server authorization.
              </p>
            </section>

            {reservationActivities.length ? (
              <section>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold text-ink">
                  <FileText className="size-3.5 text-primary" aria-hidden />
                  Recent activity
                </h3>
                <div className="divide-y divide-line rounded-card border border-line">
                  {reservationActivities.map((item) => (
                    <div key={item.id} className="px-3.5 py-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs font-medium text-ink">
                          {item.title}
                        </p>
                        <span className="shrink-0 text-[10px] text-muted">
                          {formatDateTime(item.at)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-5 text-muted">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        ) : null}
      </Dialog>

      <ConfirmationDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Cancel this reservation?"
        description="This is a prototype action. No payment refund is processed."
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        onConfirm={() => {
          if (!selected) {
            return;
          }
          cancelReservation(selected.reservation.id);
          setConfirmCancel(false);
          setSelectedId(null);
          toast.success("Reservation cancelled", {
            description: `${selected.reservation.code} is now marked cancelled.`,
          });
        }}
      >
        <div className="flex items-start gap-2.5 rounded-control border border-danger/20 bg-danger/8 p-3.5">
          <CircleAlert
            className="mt-0.5 size-4 shrink-0 text-danger"
            aria-hidden
          />
          <p className="text-xs leading-5 text-ink">
            The booking will be marked cancelled and removed from active
            operations. Guest access details will no longer be shareable.
          </p>
        </div>
      </ConfirmationDialog>
    </div>
  );
}
