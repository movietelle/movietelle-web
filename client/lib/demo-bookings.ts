/** Demo reservation links aligned with server seed / app-snapshot.json. */
export const DEMO_CHECK_IN_BOOKINGS = [
  {
    token: "mv-d530f8a61c47",
    code: "MTL-48296",
    guestName: "Josh Mendoza",
  },
  {
    token: "mv-7fa92c8401de",
    code: "MTL-48301",
    guestName: "Hannah Lim",
  },
  {
    token: "mv-3e95c7a24f10",
    code: "MTL-48293",
    guestName: "Sophia Reyes",
  },
  {
    token: "mv-b82f0d19a7c4",
    code: "MTL-48292",
    guestName: "Miguel Torres",
  },
] as const;

export const DEMO_BOOKING_REFERENCE = DEMO_CHECK_IN_BOOKINGS[0].code;

export const DEMO_CHECK_OUT_BOOKINGS = [
  {
    token: "mv-3e95c7a24f10",
    code: "MTL-48293",
    guestName: "Sophia Reyes",
  },
  {
    token: "mv-checkout-demo01",
    code: "MTL-DEMO-CO",
    guestName: "Checkout demo",
  },
] as const;
