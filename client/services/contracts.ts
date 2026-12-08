import type { AppData, Guest, Property, Registration, Reservation, Room } from "@/types/domain";

/**
 * Contract for the Express + TypeScript API.
 * The prototype implements it with local mock data when NEXT_PUBLIC_API_URL=mock.
 */
export interface CheckInContext {
  reservation: Reservation;
  guest: Guest;
  property: Property;
  room: Room;
  registration: Registration | null;
}

export interface MovietelleApi {
  verifyBooking(input: {
    reference: string;
    email: string;
    propertyId?: string;
  }): Promise<Reservation>;
  getBookingByToken(token: string): Promise<Reservation>;
  getCheckInContext(token: string): Promise<CheckInContext>;
  submitRegistration(input: {
    token: string;
    registration: Registration;
  }): Promise<Registration>;
  getSnapshot(): Promise<AppData>;
}

export interface BookingVerificationError {
  code: "not_found" | "expired" | "invalid";
  message: string;
}