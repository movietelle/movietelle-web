import type {
  BookingVerificationError,
  CheckInContext,
  MovietelleApi,
} from "@/services/contracts";
import type { CheckOutRecord, Registration, Reservation } from "@/types/domain";
import { createSeedData } from "./seed";
import { getMockApiData } from "./runtime-state";

const SIMULATED_LATENCY_MS = 480;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fail(code: BookingVerificationError["code"]): never {
  const messages: Record<BookingVerificationError["code"], string> = {
    not_found:
      "We could not find a booking with those details. Check the reference and email, or contact the property.",
    expired:
      "This check-in link has expired. Ask the property to issue a fresh link.",
    invalid:
      "This link is not valid. Use the link in your booking confirmation email.",
  };
  throw Object.assign(new Error(messages[code]), { code });
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

/** Simulated API implementation. Replace with fetch calls to Express later. */
export const mockApi: MovietelleApi = {
  async verifyBooking({ reference, email, propertyId }) {
    await delay(SIMULATED_LATENCY_MS);
    const { guests, reservations } = getMockApiData() ?? createSeedData();
    const guestEmail = (reservation: Reservation) =>
      guests.find((guest) => guest.id === reservation.guestId)?.email ?? "";
    const match = reservations.find(
      (reservation) =>
        normalize(reservation.code) === normalize(reference) &&
        normalize(guestEmail(reservation)) === normalize(email) &&
        (!propertyId || reservation.propertyId === propertyId),
    );
    if (!match) {
      fail("not_found");
    }
    if (
      match.bookingStatus === "cancelled" ||
      match.operationalStatus === "expired"
    ) {
      fail("expired");
    }
    return match;
  },

  async getBookingByToken(token) {
    const context = await this.getCheckInContext(token);
    return context.reservation;
  },

  async getCheckInContext(token): Promise<CheckInContext> {
    await delay(SIMULATED_LATENCY_MS);
    const snapshot = getMockApiData() ?? createSeedData();
    const normalized = normalize(token);
    const reservation = snapshot.reservations.find(
      (item) => item.token === normalized,
    );
    if (!reservation) {
      fail("invalid");
    }
    if (
      reservation.bookingStatus === "cancelled" ||
      reservation.operationalStatus === "expired"
    ) {
      fail("expired");
    }
    const guest =
      snapshot.guests.find((item) => item.id === reservation.guestId) ?? null;
    const property =
      snapshot.properties.find((item) => item.id === reservation.propertyId) ??
      null;
    const room =
      snapshot.rooms.find((item) => item.id === reservation.roomId) ?? null;
    if (!guest || !property || !room) {
      fail("invalid");
    }
    const registration =
      snapshot.registrations.find(
        (item) => item.reservationId === reservation.id,
      ) ?? null;
    return { reservation, guest, property, room, registration };
  },

  async submitRegistration({ token, registration }): Promise<Registration> {
    await delay(SIMULATED_LATENCY_MS);
    if (!token || !registration.primaryGuest.fullName) {
      fail("invalid");
    }
    return {
      ...registration,
      status: "submitted",
      submittedAt: new Date().toISOString(),
    };
  },

  async requestIdDocumentUpload({ fileName }) {
    await delay(SIMULATED_LATENCY_MS);
    return {
      uploadUrl: "mock://upload",
      key: `mock/${fileName}`,
      documentName: fileName,
    };
  },

  async completeCheckout({ token, notes, inventoryConfirmed }) {
    await delay(SIMULATED_LATENCY_MS);
    const context = await this.getCheckInContext(token);
    if (context.reservation.operationalStatus !== "checked_in") {
      fail("invalid");
    }
    const completedAt = new Date().toISOString();
    const reservation: Reservation = {
      ...context.reservation,
      operationalStatus: "checked_out",
      lifecycleStatus: "CHECKED_OUT",
      checkedOutAt: completedAt,
    };
    const checkOut: CheckOutRecord = {
      id: `cout-${reservation.id}-${Date.now()}`,
      reservationId: reservation.id,
      completedAt,
      completedBy: "Guest portal",
      inventoryConfirmed: inventoryConfirmed === true,
      notes: notes?.trim() || "Departure confirmed in the guest portal.",
    };
    return { reservation, checkOut };
  },

  async markReservationUnderReview(reservationId) {
    await delay(SIMULATED_LATENCY_MS);
    const snapshot = getMockApiData() ?? createSeedData();
    const reservation = snapshot.reservations.find(
      (item) => item.id === reservationId,
    );
    if (!reservation) {
      fail("not_found");
    }
    return {
      reservation: {
        ...reservation,
        registrationStatus: "under_review",
        operationalStatus: "under_review",
      },
    };
  },

  async approveReservation(reservationId) {
    await delay(SIMULATED_LATENCY_MS);
    const snapshot = getMockApiData() ?? createSeedData();
    const reservation = snapshot.reservations.find(
      (item) => item.id === reservationId,
    );
    if (!reservation) {
      fail("not_found");
    }
    const releasedAt = new Date().toISOString();
    return {
      reservation: {
        ...reservation,
        registrationStatus: "approved",
        operationalStatus: "ready_for_arrival",
        accessReleasedAt: releasedAt,
      },
    };
  },

  async confirmReservationArrival(reservationId) {
    await delay(SIMULATED_LATENCY_MS);
    const snapshot = getMockApiData() ?? createSeedData();
    const reservation = snapshot.reservations.find(
      (item) => item.id === reservationId,
    );
    if (!reservation) {
      fail("not_found");
    }
    const confirmedAt = new Date().toISOString();
    return {
      reservation: {
        ...reservation,
        operationalStatus: "checked_in",
        lifecycleStatus: "CHECKED_IN",
        arrivalConfirmedAt: confirmedAt,
        checkedInAt: confirmedAt,
      },
      checkIn: {
        id: `cin-${reservationId}-${Date.now()}`,
        reservationId,
        confirmedAt,
        confirmedBy: "Front desk · You",
        method: "Mobile link",
        accessReleased: true,
        notes: "Arrival confirmed from the operations queue.",
      },
    };
  },

  async completeStaffCheckout(reservationId) {
    await delay(SIMULATED_LATENCY_MS);
    const snapshot = getMockApiData() ?? createSeedData();
    const reservation = snapshot.reservations.find(
      (item) => item.id === reservationId,
    );
    if (!reservation) {
      fail("not_found");
    }
    const completedAt = new Date().toISOString();
    return {
      reservation: {
        ...reservation,
        operationalStatus: "checked_out",
        lifecycleStatus: "CHECKED_OUT",
        checkedOutAt: completedAt,
      },
      checkOut: {
        id: `cout-${reservationId}-${Date.now()}`,
        reservationId,
        completedAt,
        completedBy: "Front desk · You",
        inventoryConfirmed: true,
        notes: "Departure confirmed from the operations queue.",
      },
    };
  },

  async getStaffIdDocumentDownload(reservationId) {
    await delay(SIMULATED_LATENCY_MS);
    const snapshot = getMockApiData() ?? createSeedData();
    const registration = snapshot.registrations.find(
      (item) => item.reservationId === reservationId,
    );
    const documentKey = registration?.identification.documentKey;
    if (typeof documentKey !== "string" || !documentKey) {
      throw new Error(
        "No uploaded ID file is stored in prototype mode. Connect the API to download objects from Neon storage.",
      );
    }
    return {
      downloadUrl: `mock://id-document/${encodeURIComponent(documentKey)}`,
      documentName:
        registration.identification.documentName || "guest-id",
    };
  },

  async getSnapshot() {
    await delay(SIMULATED_LATENCY_MS);
    return getMockApiData() ?? createSeedData();
  },
};
