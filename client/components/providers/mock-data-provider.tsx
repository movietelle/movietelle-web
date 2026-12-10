"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from "react";
import type {
  Activity,
  AppData,
  BookingAttempt,
  BookingHold,
  Guest,
  Payment,
  PaymentTransaction,
  Property,
  Registration,
  Reservation,
  Room,
  StaffTask,
  CheckInRecord,
  CheckOutRecord,
} from "@/types/domain";
import { useToday } from "@/hooks/use-today";
import { movietelleApi } from "@/services/api";
import { createSeedData } from "@/services/mock/seed";
import { setMockApiData } from "@/services/mock/runtime-state";
import { applyAction, type DataAction } from "@/services/mock/store";
import { accessEligibility } from "@/services/selectors";
import {
  findAvailableRoomForType,
  isHoldActive,
  isPhysicalRoomAvailable,
  validateStayDates,
} from "@/services/booking/availability";
import {
  calculateStayPricing,
  toPricingSnapshot,
} from "@/services/booking/pricing";
import {
  simulatedPaymentProvider,
  type SimulatedPaymentOutcome,
} from "@/services/booking/payment";
import {
  bookingId,
  bookingReference,
  confirmationToken as makeConfirmationToken,
  guestPortalToken,
} from "@/services/booking/records";
import type {
  BeginBookingInput,
  BeginBookingResult,
  ProcessPaymentResult,
} from "@/services/booking/checkout-types";
import {
  httpBeginBooking,
  httpProcessBookingPayment,
  httpReleaseBookingHold,
} from "@/services/http/public-booking-api";
import {
  httpPatchReservation,
  httpUpdatePayment,
  httpUpdateSettings,
  httpUpdateTask,
  httpUpsertGuest,
  httpUpsertProperty,
  httpUpsertRoom,
} from "@/services/http/admin-resources-api";

export type {
  BeginBookingInput,
  BeginBookingResult,
  ProcessPaymentResult,
} from "@/services/booking/checkout-types";

const STORAGE_KEY = "movietelle:prototype-data:v1";
const USE_MOCK_API = process.env.NEXT_PUBLIC_API_URL === "mock";

interface MockDataContextValue {
  data: AppData;
  ready: boolean;
  dispatch: React.Dispatch<DataAction>;
  submitGuestRegistration: (registration: Registration) => Promise<void>;
  submitGuestCheckout: (input: {
    token: string;
    notes: string;
    inventoryConfirmed: boolean;
  }) => Promise<void>;
  markUnderReview: (reservationId: string) => Promise<void>;
  approveRegistration: (reservationId: string) => Promise<void>;
  confirmArrival: (reservationId: string) => Promise<void>;
  completeCheckout: (reservationId: string) => Promise<void>;
  cancelReservation: (reservationId: string) => Promise<void>;
  updateGuest: (guest: Guest) => Promise<void>;
  upsertProperty: (property: Property) => Promise<void>;
  upsertRoom: (room: Room) => Promise<void>;
  updatePayment: (id: string, patch: Partial<Payment>) => Promise<void>;
  updateTask: (id: string, patch: Partial<StaffTask>) => Promise<void>;
  updateSettings: (patch: Partial<AppData["settings"]>) => Promise<void>;
  addActivity: (activity: Activity) => void;
  resetDemoData: () => void;
  beginBookingCheckout: (
    input: BeginBookingInput,
  ) => Promise<BeginBookingResult>;
  processBookingPayment: (
    attemptId: string,
    outcome: SimulatedPaymentOutcome,
  ) => Promise<ProcessPaymentResult>;
  releaseBookingHold: (holdId: string) => void;
  refreshSnapshotFromApi: () => Promise<void>;
}

const MockDataContext = createContext<MockDataContextValue | null>(null);

function now(): string {
  return new Date().toISOString();
}

/**
 * Stored prototype data can predate newer domain fields. Merge it over a fresh
 * seed so public booking pages never receive undefined collections.
 */
function storedLifecycle(reservation: AppData["reservations"][number]) {
  if (
    reservation.bookingStatus === "cancelled" ||
    reservation.operationalStatus === "cancelled"
  ) {
    return "CANCELLED" as const;
  }
  if (reservation.operationalStatus === "expired") {
    return "EXPIRED" as const;
  }
  if (reservation.operationalStatus === "checked_out") {
    return "CHECKED_OUT" as const;
  }
  if (reservation.operationalStatus === "checked_in") {
    return "CHECKED_IN" as const;
  }
  if (reservation.bookingStatus === "pending") {
    return "PENDING_PAYMENT" as const;
  }
  return "CONFIRMED" as const;
}

function normalizeStoredData(parsed: AppData): AppData {
  const seed = createSeedData();
  return {
    ...seed,
    ...parsed,
    reservations: parsed.reservations.map((reservation) => ({
      ...reservation,
      lifecycleStatus:
        reservation.lifecycleStatus ?? storedLifecycle(reservation),
      confirmationToken: reservation.confirmationToken ?? null,
      pricingSnapshot: reservation.pricingSnapshot ?? null,
      paymentSnapshot: reservation.paymentSnapshot ?? null,
      specialRequests: reservation.specialRequests ?? "",
      additionalGuests: reservation.additionalGuests ?? [],
    })),
    bookingHolds: parsed.bookingHolds ?? seed.bookingHolds,
    roomBlocks: parsed.roomBlocks ?? seed.roomBlocks,
    bookingAttempts: parsed.bookingAttempts ?? seed.bookingAttempts,
    paymentTransactions: parsed.paymentTransactions ?? seed.paymentTransactions,
    properties: parsed.properties.map((property) => {
      const seeded = seed.properties.find((item) => item.id === property.id);
      return {
        ...seeded,
        ...property,
        slug: property.slug ?? seeded?.slug ?? property.id,
      };
    }),
    roomTypes:
      Array.isArray(parsed.roomTypes) && parsed.roomTypes.length
        ? parsed.roomTypes
        : seed.roomTypes,
    rooms: parsed.rooms.map((room) => ({
      ...room,
      roomTypeId:
        room.roomTypeId ??
        seed.rooms.find((item) => item.id === room.id)?.roomTypeId ??
        seed.roomTypes.find(
          (type) =>
            type.propertyId === room.propertyId && type.name === room.type,
        )?.id ??
        "",
    })),
    settings: { ...seed.settings, ...parsed.settings },
  };
}

function activity(
  type: Activity["type"],
  title: string,
  description: string,
  reservationId?: string,
): Activity {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    description,
    type,
    at: now(),
    reservationId,
  };
}

export function MockDataProvider({ children }: { children: React.ReactNode }) {
  const [data, dispatch] = useReducer(applyAction, undefined, createSeedData);
  const [ready, setReady] = useState(false);
  const today = useToday();

  const refreshSnapshotFromApi = useCallback(async () => {
    if (USE_MOCK_API) {
      return;
    }
    const snapshot = await movietelleApi.getSnapshot();
    dispatch({ type: "hydrate", data: normalizeStoredData(snapshot) });
  }, []);

  useEffect(() => {
    let cancelled = false;

    const hydrateFromStorage = () => {
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as AppData;
          if (Array.isArray(parsed.reservations) && parsed.settings) {
            dispatch({ type: "hydrate", data: normalizeStoredData(parsed) });
          }
        }
      } catch {
        // Corrupted prototype data is ignored; the seed remains usable.
      }
    };

    const init = async () => {
      if (!USE_MOCK_API) {
        try {
          const snapshot = await movietelleApi.getSnapshot();
          if (!cancelled) {
            dispatch({ type: "hydrate", data: normalizeStoredData(snapshot) });
            setReady(true);
            return;
          }
        } catch {
          // Fall back to local prototype storage when the API is unreachable.
        }
      }

      if (!cancelled) {
        hydrateFromStorage();
        setReady(true);
      }
    };

    const timer = window.setTimeout(() => {
      void init();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!ready || !USE_MOCK_API) {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage can be unavailable in private browsing; state still works.
    }
  }, [data, ready]);

  useEffect(() => {
    setMockApiData(data);
  }, [data]);

  useEffect(() => {
    const expire = () =>
      dispatch({ type: "booking/expire", now: new Date().toISOString() });
    expire();
    const timer = window.setInterval(expire, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const submitGuestRegistration = useCallback(
    async (registration: Registration) => {
      const confirmed = await movietelleApi.submitRegistration({
        token: registration.token,
        registration,
      });
      dispatch({
        type: "registration/submit",
        registration: confirmed,
        activity: activity(
          "registration",
          "Registration submitted",
          `${confirmed.primaryGuest.fullName} completed the guest form.`,
          confirmed.reservationId,
        ),
      });
    },
    [],
  );

  const submitGuestCheckout = useCallback(
    async (input: {
      token: string;
      notes: string;
      inventoryConfirmed: boolean;
    }) => {
      const result = await movietelleApi.completeCheckout(input);
      dispatch({
        type: "reservation/update",
        id: result.reservation.id,
        patch: {
          operationalStatus: result.reservation.operationalStatus,
          lifecycleStatus: result.reservation.lifecycleStatus,
          checkedOutAt: result.reservation.checkedOutAt,
        },
        activity: activity(
          "checkout",
          "Check-out completed",
          "Departure confirmed and the room was returned to housekeeping.",
          result.reservation.id,
        ),
      });
      dispatch({ type: "checkout/add", record: result.checkOut });
    },
    [],
  );

  const markUnderReview = useCallback(async (reservationId: string) => {
    if (!USE_MOCK_API) {
      const result =
        await movietelleApi.markReservationUnderReview(reservationId);
      dispatch({
        type: "reservation/update",
        id: reservationId,
        patch: {
          registrationStatus: result.reservation.registrationStatus,
          operationalStatus: result.reservation.operationalStatus,
        },
        activity: activity(
          "registration",
          "Registration under review",
          "A staff member opened a registration for review.",
          reservationId,
        ),
      });
      if (result.registration) {
        dispatch({
          type: "registration/review",
          id: result.registration.id,
          status: "under_review",
          reviewNote: "Pending staff verification.",
        });
      } else {
        dispatch({
          type: "registration/review",
          id: `reg-${reservationId}`,
          status: "under_review",
          reviewNote: "Pending staff verification.",
        });
      }
      return;
    }
    dispatch({
      type: "reservation/update",
      id: reservationId,
      patch: {
        registrationStatus: "under_review",
        operationalStatus: "under_review",
      },
      activity: activity(
        "registration",
        "Registration under review",
        "A staff member opened a registration for review.",
        reservationId,
      ),
    });
    dispatch({
      type: "registration/review",
      id: `reg-${reservationId}`,
      status: "under_review",
      reviewNote: "Pending staff verification.",
    });
  }, []);

  const approveRegistration = useCallback(
    async (reservationId: string) => {
      const reservation = data.reservations.find(
        (item) => item.id === reservationId,
      );
      if (!reservation || reservation.registrationStatus !== "under_review") {
        return;
      }
      const eligibility = accessEligibility(
        data,
        { ...reservation, registrationStatus: "approved" },
        today || reservation.checkIn,
      );
      if (!eligibility.allowed) {
        return;
      }
      if (!USE_MOCK_API) {
        const result = await movietelleApi.approveReservation(reservationId);
        dispatch({
          type: "registration/review",
          id: result.registration?.id ?? `reg-${reservationId}`,
          status: "approved",
          reviewNote: null,
        });
        dispatch({
          type: "reservation/update",
          id: reservationId,
          patch: {
            registrationStatus: result.reservation.registrationStatus,
            operationalStatus: result.reservation.operationalStatus,
            accessReleasedAt: result.reservation.accessReleasedAt,
          },
          activity: activity(
            "arrival",
            "Access instructions released",
            "Registration approved and manual access details unlocked.",
            reservationId,
          ),
        });
        return;
      }
      dispatch({
        type: "registration/review",
        id: `reg-${reservationId}`,
        status: "approved",
        reviewNote: null,
      });
      dispatch({
        type: "reservation/update",
        id: reservationId,
        patch: {
          registrationStatus: "approved",
          operationalStatus: "ready_for_arrival",
          accessReleasedAt: now(),
        },
        activity: activity(
          "arrival",
          "Access instructions released",
          "Registration approved and manual access details unlocked.",
          reservationId,
        ),
      });
    },
    [data, today],
  );

  const confirmArrival = useCallback(async (reservationId: string) => {
    if (!USE_MOCK_API) {
      const result =
        await movietelleApi.confirmReservationArrival(reservationId);
      dispatch({
        type: "reservation/update",
        id: reservationId,
        patch: {
          operationalStatus: result.reservation.operationalStatus,
          lifecycleStatus: result.reservation.lifecycleStatus,
          arrivalConfirmedAt: result.reservation.arrivalConfirmedAt,
          checkedInAt: result.reservation.checkedInAt,
        },
        activity: activity(
          "arrival",
          "Arrival confirmed",
          "Guest checked in and room access is active.",
          reservationId,
        ),
      });
      if (result.checkIn) {
        dispatch({ type: "checkin/add", record: result.checkIn });
      }
      return;
    }
    const confirmedAt = now();
    dispatch({
      type: "reservation/update",
      id: reservationId,
      patch: {
        operationalStatus: "checked_in",
        lifecycleStatus: "CHECKED_IN",
        arrivalConfirmedAt: confirmedAt,
        checkedInAt: confirmedAt,
      },
      activity: activity(
        "arrival",
        "Arrival confirmed",
        "Guest checked in and room access is active.",
        reservationId,
      ),
    });
    const record: CheckInRecord = {
      id: `cin-${reservationId}-${Date.now()}`,
      reservationId,
      confirmedAt,
      confirmedBy: "Front desk · You",
      method: "Mobile link",
      accessReleased: true,
      notes: "Arrival confirmed from the operations queue.",
    };
    dispatch({ type: "checkin/add", record });
  }, []);

  const completeCheckout = useCallback(async (reservationId: string) => {
    if (!USE_MOCK_API) {
      const result = await movietelleApi.completeStaffCheckout(reservationId);
      dispatch({
        type: "reservation/update",
        id: reservationId,
        patch: {
          operationalStatus: result.reservation.operationalStatus,
          lifecycleStatus: result.reservation.lifecycleStatus,
          checkedOutAt: result.reservation.checkedOutAt,
        },
        activity: activity(
          "checkout",
          "Check-out completed",
          "Departure confirmed and the room was returned to housekeeping.",
          reservationId,
        ),
      });
      if (result.checkOut) {
        dispatch({ type: "checkout/add", record: result.checkOut });
      }
      return;
    }
    const completedAt = now();
    dispatch({
      type: "reservation/update",
      id: reservationId,
      patch: {
        operationalStatus: "checked_out",
        lifecycleStatus: "CHECKED_OUT",
        checkedOutAt: completedAt,
      },
      activity: activity(
        "checkout",
        "Check-out completed",
        "Departure confirmed and the room was returned to housekeeping.",
        reservationId,
      ),
    });
    const record: CheckOutRecord = {
      id: `cout-${reservationId}-${Date.now()}`,
      reservationId,
      completedAt,
      completedBy: "Front desk · You",
      inventoryConfirmed: true,
      notes: "Departure confirmed in the guest portal.",
    };
    dispatch({ type: "checkout/add", record });
  }, []);

  const cancelReservation = useCallback(async (reservationId: string) => {
    const patch = {
      operationalStatus: "cancelled" as const,
      bookingStatus: "cancelled" as const,
      lifecycleStatus: "CANCELLED" as const,
      accessReleasedAt: null,
    };
    if (!USE_MOCK_API) {
      await httpPatchReservation(reservationId, patch);
    }
    dispatch({
      type: "reservation/update",
      id: reservationId,
      patch,
      activity: activity(
        "registration",
        "Reservation cancelled",
        "The booking was cancelled by staff.",
        reservationId,
      ),
    });
  }, []);

  const beginBookingCheckout = useCallback(
    async (input: BeginBookingInput): Promise<BeginBookingResult> => {
      if (!USE_MOCK_API) {
        const result = await httpBeginBooking(input);
        if (!result.ok) {
          return result;
        }
        dispatch({ type: "booking/hold/add", hold: result.hold });
        dispatch({ type: "booking/attempt/add", attempt: result.attempt });
        return result;
      }
      const startedAt = new Date().toISOString();
      const currentDate = startedAt.slice(0, 10);
      const dates = validateStayDates(
        input.checkIn,
        input.checkOut,
        currentDate,
      );
      if (!dates.valid) {
        return { ok: false, message: dates.message ?? "Invalid stay dates." };
      }
      const roomType = data.roomTypes.find(
        (item) => item.id === input.roomTypeId,
      );
      if (!roomType) {
        return { ok: false, message: "This room type is no longer available." };
      }
      if (roomType.capacity < input.adults + input.children) {
        return {
          ok: false,
          message: `This room type sleeps up to ${roomType.capacity} guests.`,
        };
      }
      const pricing = calculateStayPricing({
        nightlyRate: roomType.baseRate,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        settings: data.settings,
        paymentOption: input.paymentOption,
      });
      const room = findAvailableRoomForType(
        data,
        roomType.id,
        input.checkIn,
        input.checkOut,
        startedAt,
      );
      if (!room) {
        return {
          ok: false,
          message:
            "No physical room is available for these dates. Another guest may have just booked it.",
        };
      }
      const holdMinutes = Math.max(1, data.settings.holdMinutes);
      const hold: BookingHold = {
        id: bookingId("hold"),
        roomTypeId: roomType.id,
        propertyId: roomType.propertyId,
        roomId: room.id,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        createdAt: startedAt,
        expiresAt: new Date(Date.now() + holdMinutes * 60_000).toISOString(),
        status: "active",
      };
      const attempt: BookingAttempt = {
        id: bookingId("attempt"),
        holdId: hold.id,
        roomTypeId: roomType.id,
        propertyId: roomType.propertyId,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        adults: input.adults,
        children: input.children,
        guest: input.guest,
        additionalGuests: input.additionalGuests,
        specialRequests: input.specialRequests,
        paymentOption: input.paymentOption,
        method: input.method,
        pricing: toPricingSnapshot(pricing, startedAt),
        status: "PENDING_PAYMENT",
        paymentState: "PENDING",
        reservationId: null,
        confirmationToken: null,
        createdAt: startedAt,
        updatedAt: startedAt,
      };
      dispatch({ type: "booking/hold/add", hold });
      dispatch({ type: "booking/attempt/add", attempt });
      return { ok: true, attempt, hold };
    },
    [data],
  );

  const processBookingPayment = useCallback(
    async (
      attemptId: string,
      outcome: SimulatedPaymentOutcome,
    ): Promise<ProcessPaymentResult> => {
      if (!USE_MOCK_API) {
        const result = await httpProcessBookingPayment(attemptId, outcome);
        if (result.ok && result.confirm) {
          dispatch({
            type: "booking/confirm",
            now: result.confirm.now,
            attemptId: result.confirm.attemptId,
            holdId: result.confirm.holdId,
            guest: result.confirm.guest,
            reservation: result.confirm.reservation,
            payment: result.confirm.payment,
            transaction: result.confirm.transaction,
            activity: activity(
              "payment",
              "Direct booking confirmed",
              `${result.confirm.guest.fullName} booked ${result.confirm.reservation.code} · ${result.confirm.reservation.checkIn} to ${result.confirm.reservation.checkOut}.`,
              result.confirm.reservation.id,
            ),
          });
          return {
            ok: true,
            reservation: result.reservation,
            confirmationToken: result.confirmationToken,
          };
        }
        if (!result.ok) {
          const failed = result as {
            ok: false;
            message: string;
            attempt?: BookingAttempt;
            hold?: BookingHold;
            transaction?: PaymentTransaction;
          };
          if (failed.transaction) {
            dispatch({
              type: "booking/transaction/add",
              transaction: failed.transaction,
            });
          }
          if (failed.attempt) {
            dispatch({
              type: "booking/attempt/update",
              id: failed.attempt.id,
              patch: {
                status: failed.attempt.status,
                paymentState: failed.attempt.paymentState,
                updatedAt: failed.attempt.updatedAt,
              },
            });
          }
          if (failed.hold) {
            dispatch({
              type: "booking/hold/status",
              id: failed.hold.id,
              status: failed.hold.status as BookingHold["status"],
            });
          }
          return { ok: false, message: failed.message };
        }
        return { ok: false, message: "Invalid payment response." };
      }
      const attempt = data.bookingAttempts.find(
        (item) => item.id === attemptId,
      );
      if (!attempt) {
        return { ok: false, message: "This payment session was not found." };
      }
      if (attempt.paymentState === "SUCCEEDED" && attempt.reservationId) {
        const existing = data.reservations.find(
          (item) => item.id === attempt.reservationId,
        );
        if (existing?.confirmationToken) {
          return {
            ok: true,
            reservation: existing,
            confirmationToken: existing.confirmationToken,
          };
        }
      }
      if (attempt.paymentState === "PROCESSING") {
        return {
          ok: false,
          message: "This payment is already being processed. Please wait.",
        };
      }
      if (attempt.status !== "PENDING_PAYMENT") {
        return {
          ok: false,
          message: "This payment session has already been completed.",
        };
      }
      const processingAt = new Date().toISOString();
      const hold = data.bookingHolds.find((item) => item.id === attempt.holdId);
      if (!hold || !isHoldActive(hold, processingAt)) {
        dispatch({ type: "booking/expire", now: processingAt });
        return {
          ok: false,
          message:
            "Your room hold has expired. Choose your room again to restart the booking.",
        };
      }

      dispatch({
        type: "booking/attempt/update",
        id: attemptId,
        patch: { paymentState: "PROCESSING", updatedAt: processingAt },
      });

      const result = await simulatedPaymentProvider.process({
        attemptId,
        amount: attempt.pricing.dueNow,
        currency: "PHP",
        method: attempt.method,
        description: `Movietelle stay · ${attempt.checkIn} to ${attempt.checkOut}`,
        outcome,
      });

      if (result.state !== "SUCCEEDED") {
        const transaction: PaymentTransaction = {
          id: bookingId("txn"),
          attemptId: attempt.id,
          reservationId: null,
          kind: "charge",
          state: result.state,
          amount: attempt.pricing.dueNow,
          method: attempt.method,
          reference: result.reference,
          createdAt: result.processedAt,
          note: "Simulated payment did not complete.",
        };
        dispatch({ type: "booking/transaction/add", transaction });
        dispatch({
          type: "booking/attempt/update",
          id: attempt.id,
          patch: {
            status:
              result.state === "CANCELLED" ? "CANCELLED" : "PAYMENT_FAILED",
            paymentState: result.state,
            updatedAt: result.processedAt,
          },
        });
        dispatch({
          type: "booking/hold/status",
          id: attempt.holdId,
          status: "released",
        });
        return {
          ok: false,
          message:
            result.state === "CANCELLED"
              ? "Payment was cancelled. Your card was not charged and the room hold has been released."
              : "Payment failed. No booking was created and the room hold has been released. You can try again.",
        };
      }

      const confirmedAt = new Date().toISOString();
      if (
        hold.expiresAt <= confirmedAt ||
        !isPhysicalRoomAvailable(
          data,
          hold.roomId,
          attempt.checkIn,
          attempt.checkOut,
          confirmedAt,
          hold.id,
        )
      ) {
        dispatch({
          type: "booking/attempt/update",
          id: attempt.id,
          patch: {
            status: "EXPIRED",
            paymentState: "FAILED",
            updatedAt: confirmedAt,
          },
        });
        dispatch({
          type: "booking/hold/status",
          id: attempt.holdId,
          status: "expired",
        });
        return {
          ok: false,
          message:
            "The room became unavailable before confirmation. No booking was created.",
        };
      }

      const normalizedEmail = attempt.guest.email.trim().toLowerCase();
      const existingGuest = data.guests.find(
        (guest) => guest.email.trim().toLowerCase() === normalizedEmail,
      );
      const guest: Guest = existingGuest
        ? {
            ...existingGuest,
            fullName: attempt.guest.fullName,
            phone: attempt.guest.phone,
            address: attempt.guest.address,
            city: attempt.guest.city,
            country: attempt.guest.country,
          }
        : {
            id: bookingId("guest"),
            fullName: attempt.guest.fullName,
            email: attempt.guest.email,
            phone: attempt.guest.phone,
            address: attempt.guest.address,
            city: attempt.guest.city,
            country: attempt.guest.country,
            idType: null,
            idNumber: null,
            idSubmittedAt: null,
            createdAt: confirmedAt,
            tags: ["Direct booking"],
          };

      const code = bookingReference(data);
      const portalToken = guestPortalToken(data);
      const confirmation = makeConfirmationToken(data);
      const paymentStatus =
        attempt.paymentOption === "deposit" ? "partial" : "paid";
      const payment: Payment = {
        id: bookingId("pay"),
        reservationId: "",
        amount: attempt.pricing.dueNow,
        method: attempt.method,
        status: paymentStatus,
        paidAt: result.processedAt,
        reference: result.reference,
        refundedAmount: 0,
      };
      const reservation: Reservation = {
        id: bookingId("res"),
        code,
        token: portalToken,
        guestId: guest.id,
        propertyId: attempt.propertyId,
        roomId: hold.roomId,
        checkIn: attempt.checkIn,
        checkOut: attempt.checkOut,
        adults: attempt.adults,
        children: attempt.children,
        bookingStatus: "confirmed",
        lifecycleStatus: "CONFIRMED",
        paymentStatus,
        totalAmount: attempt.pricing.total,
        balance: attempt.pricing.remainingBalance,
        confirmationToken: confirmation,
        pricingSnapshot: attempt.pricing,
        paymentSnapshot: {
          method: attempt.method,
          option: attempt.paymentOption,
          amountPaid: attempt.pricing.dueNow,
          remainingBalance: attempt.pricing.remainingBalance,
          status: paymentStatus,
          reference: result.reference,
          paidAt: result.processedAt,
        },
        specialRequests: attempt.specialRequests,
        additionalGuests: attempt.additionalGuests,
        registrationStatus: "not_started",
        operationalStatus: "not_started",
        arrivalConfirmedAt: null,
        checkedInAt: null,
        checkedOutAt: null,
        accessReleasedAt: null,
        notes: attempt.specialRequests,
        createdAt: confirmedAt,
      };
      payment.reservationId = reservation.id;
      const transaction: PaymentTransaction = {
        id: bookingId("txn"),
        attemptId: attempt.id,
        reservationId: reservation.id,
        kind: "charge",
        state: "SUCCEEDED",
        amount: attempt.pricing.dueNow,
        method: attempt.method,
        reference: result.reference,
        createdAt: result.processedAt,
        note:
          attempt.paymentOption === "deposit"
            ? "Deposit collected. Remaining balance due later."
            : "Full payment collected.",
      };
      dispatch({
        type: "booking/confirm",
        now: confirmedAt,
        attemptId: attempt.id,
        holdId: attempt.holdId,
        guest,
        reservation,
        payment,
        transaction,
        activity: activity(
          "payment",
          "Direct booking confirmed",
          `${guest.fullName} booked ${code} · ${attempt.checkIn} to ${attempt.checkOut}.`,
          reservation.id,
        ),
      });
      return { ok: true, reservation, confirmationToken: confirmation };
    },
    [data],
  );

  const releaseBookingHold = useCallback(async (holdId: string) => {
    if (!USE_MOCK_API) {
      await httpReleaseBookingHold(holdId);
    }
    dispatch({ type: "booking/hold/status", id: holdId, status: "released" });
  }, []);

  const updatePayment = useCallback(
    async (id: string, patch: Partial<Payment>) => {
      const payment = data.payments.find((item) => item.id === id);
      const previousRefund = payment?.refundedAmount ?? 0;
      if (!USE_MOCK_API) {
        const saved = await httpUpdatePayment(id, patch);
        dispatch({ type: "payment/update", id, patch: saved.payment });
        if (saved.reservation) {
          dispatch({
            type: "reservation/update",
            id: saved.reservation.id,
            patch: {
              paymentStatus: saved.reservation.paymentStatus,
              balance: saved.reservation.balance,
            },
          });
        }
      } else {
        dispatch({ type: "payment/update", id, patch });
      }
      const nextRefund = patch.refundedAmount ?? previousRefund;
      if (!payment || nextRefund <= previousRefund) {
        return;
      }
      const refunded = nextRefund - previousRefund;
      dispatch({
        type: "booking/transaction/add",
        transaction: {
          id: bookingId("txn"),
          attemptId: null,
          reservationId: payment.reservationId,
          kind: "refund",
          state:
            nextRefund >= (patch.amount ?? payment.amount)
              ? "REFUNDED"
              : "PARTIALLY_REFUNDED",
          amount: refunded,
          method: patch.method ?? payment.method,
          reference: `RF-${payment.reference.slice(-8).toUpperCase()}`,
          createdAt: new Date().toISOString(),
          note: "Refund recorded from the staff workspace.",
        },
      });
    },
    [data.payments],
  );

  const value = useMemo<MockDataContextValue>(
    () => ({
      data,
      ready,
      dispatch,
      submitGuestRegistration,
      submitGuestCheckout,
      markUnderReview,
      approveRegistration,
      confirmArrival,
      completeCheckout,
      cancelReservation,
      updateGuest: async (guest) => {
        if (!USE_MOCK_API) {
          await httpUpsertGuest(guest);
        }
        dispatch({ type: "guest/upsert", guest });
      },
      upsertProperty: async (property) => {
        if (!USE_MOCK_API) {
          await httpUpsertProperty(property);
        }
        dispatch({ type: "property/upsert", property });
      },
      upsertRoom: async (room) => {
        if (!USE_MOCK_API) {
          await httpUpsertRoom(room);
        }
        dispatch({ type: "room/upsert", room });
      },
      updatePayment,
      updateTask: async (id, patch) => {
        if (!USE_MOCK_API) {
          await httpUpdateTask(id, patch);
        }
        dispatch({ type: "task/update", id, patch });
      },
      updateSettings: async (patch) => {
        if (!USE_MOCK_API) {
          await httpUpdateSettings(patch);
        }
        dispatch({ type: "settings/update", patch });
      },
      addActivity: (item) => dispatch({ type: "activity/add", activity: item }),
      resetDemoData: () => dispatch({ type: "reset", data: createSeedData() }),
      beginBookingCheckout,
      processBookingPayment,
      releaseBookingHold,
      refreshSnapshotFromApi,
    }),
    [
      data,
      ready,
      refreshSnapshotFromApi,
      submitGuestRegistration,
      submitGuestCheckout,
      markUnderReview,
      approveRegistration,
      confirmArrival,
      completeCheckout,
      cancelReservation,
      beginBookingCheckout,
      processBookingPayment,
      releaseBookingHold,
      updatePayment,
    ],
  );

  return (
    <MockDataContext.Provider value={value}>
      {children}
    </MockDataContext.Provider>
  );
}

export function useMockData(): MockDataContextValue {
  const context = useContext(MockDataContext);
  if (!context) {
    throw new Error("useMockData must be used inside MockDataProvider");
  }
  return context;
}
