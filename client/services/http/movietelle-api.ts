import type {
  BookingVerificationError,
  CheckInContext,
  MovietelleApi,
} from "@/services/contracts";
import type {
  AppData,
  CheckOutRecord,
  Registration,
  Reservation,
} from "@/types/domain";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

async function parseBookingError(
  response: Response,
): Promise<BookingVerificationError> {
  const body = (await response.json().catch(() => null)) as {
    error?: BookingVerificationError;
  } | null;
  if (body?.error?.code) {
    return body.error;
  }
  return {
    code: response.status === 404 ? "invalid" : "not_found",
    message: "Unable to verify this booking link.",
  };
}

function throwBookingError(error: BookingVerificationError): never {
  throw Object.assign(new Error(error.message), { code: error.code });
}

export const httpMovietelleApi: MovietelleApi = {
  async getCheckInContext(token) {
    const response = await fetch(
      `${API_BASE}/api/guest/check-in/${encodeURIComponent(token)}`,
    );
    if (!response.ok) {
      throwBookingError(await parseBookingError(response));
    }
    return (await response.json()) as CheckInContext;
  },

  async getBookingByToken(token) {
    const context = await this.getCheckInContext(token);
    return context.reservation;
  },

  async verifyBooking({ reference, email, propertyId }) {
    const response = await fetch(`${API_BASE}/api/guest/bookings/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, email, propertyId }),
    });
    if (!response.ok) {
      throwBookingError(await parseBookingError(response));
    }
    return (await response.json()) as Reservation;
  },

  async submitRegistration({ token, registration }) {
    const response = await fetch(
      `${API_BASE}/api/guest/check-in/${encodeURIComponent(token)}/registration`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(registration),
      },
    );
    if (!response.ok) {
      throwBookingError(await parseBookingError(response));
    }
    return (await response.json()) as Registration;
  },

  async requestIdDocumentUpload({ token, fileName, contentType }) {
    const response = await fetch(
      `${API_BASE}/api/guest/check-in/${encodeURIComponent(token)}/id-upload`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName, contentType }),
      },
    );
    if (!response.ok) {
      throwBookingError(await parseBookingError(response));
    }
    return (await response.json()) as {
      uploadUrl: string;
      key: string;
      documentName: string;
    };
  },

  async completeCheckout({ token, notes, inventoryConfirmed }) {
    const response = await fetch(
      `${API_BASE}/api/guest/check-in/${encodeURIComponent(token)}/checkout`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes, inventoryConfirmed }),
      },
    );
    if (!response.ok) {
      throwBookingError(await parseBookingError(response));
    }
    return (await response.json()) as {
      reservation: Reservation;
      checkOut: CheckOutRecord;
    };
  },

  async getSnapshot() {
    const response = await fetch(`${API_BASE}/api/snapshot`);
    if (!response.ok) {
      throw new Error("Unable to load application snapshot.");
    }
    return (await response.json()) as AppData;
  },
};