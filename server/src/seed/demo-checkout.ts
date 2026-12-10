function todayPlus(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function isoTimestamp(daysAgo: number, hour: number, minute = 0): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - daysAgo);
  date.setUTCHours(hour - 8, minute, 0, 0);
  return date.toISOString();
}

/** Checked-in stay for exercising the guest check-out flow against the API. */
export const demoCheckoutReservation = {
  id: "res-checkout-demo",
  code: "MTL-DEMO-CO",
  token: "mv-checkout-demo01",
  guestId: "guest-sophia",
  propertyId: "prop-makati",
  roomId: "room-makati-1",
  checkIn: todayPlus(-1),
  checkOut: todayPlus(2),
  adults: 2,
  children: 0,
  bookingStatus: "confirmed",
  lifecycleStatus: "CHECKED_IN",
  paymentStatus: "paid",
  totalAmount: 15600,
  balance: 0,
  confirmationToken: null,
  pricingSnapshot: null,
  paymentSnapshot: null,
  specialRequests: "",
  additionalGuests: [],
  registrationStatus: "approved",
  operationalStatus: "checked_in",
  arrivalConfirmedAt: isoTimestamp(1, 14),
  checkedInAt: isoTimestamp(1, 15, 30),
  checkedOutAt: null,
  accessReleasedAt: isoTimestamp(1, 13),
  notes: "Demo reservation for API check-out.",
  createdAt: isoTimestamp(14, 9),
};

export const demoCheckoutToken = demoCheckoutReservation.token;
