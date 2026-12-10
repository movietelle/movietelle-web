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

export const demoProperty = {
  id: "prop-makati",
  slug: "san-lorenzo-suites",
  name: "San Lorenzo Suites",
  city: "Makati",
  province: "Metro Manila",
  address: "48 San Lorenzo Road, Makati City",
  description:
    "Serviced suites in a walkable neighborhood near Ayala Avenue, Salcedo Park, and the financial district.",
  accent: "#687D68",
  photos: ["Suite interior", "Workspace", "Building lobby"],
  amenities: ["Fast Wi-Fi", "Air conditioning", "Laundry", "Elevator", "Desk"],
  houseRules: [
    "Check-in begins at 2:00 PM and check-out is by 12:00 NN.",
    "Please keep shared areas clear of luggage after 8:00 AM.",
    "Smoking is only permitted in the designated ground-floor area.",
  ],
  checkInTime: "14:00",
  checkOutTime: "12:00",
  managerName: "Rica Medina",
  managerPhone: "+63 916 555 0188",
  accessInstructions: [
    {
      id: "acc-makati-code",
      type: "door_code",
      label: "Unit door code",
      details:
        "After approval, the six-digit door code becomes available here. Enter it on the keypad to the left of the unit door.",
    },
  ],
  releaseConditions: {
    requireRegistrationSubmitted: true,
    requireIdentityReviewed: false,
    requirePaymentCleared: true,
    hoursBeforeArrival: 12,
  },
};

export const demoGuest = {
  id: "guest-sophia",
  fullName: "Sophia Reyes",
  email: "sophia.reyes@example.com",
  phone: "+63 916 778 2215",
  address: "14 Narra Lane, Alabang",
  city: "Muntinlupa",
  country: "Philippines",
  idType: null,
  idNumber: null,
  idSubmittedAt: null,
  createdAt: isoTimestamp(12, 11),
  tags: ["New guest"],
};

export const demoRoom = {
  id: "room-makati-1",
  propertyId: "prop-makati",
  roomTypeId: "rt-makati-studio",
  name: "Suite 604",
  type: "Studio",
  floor: "6F",
  capacity: 2,
  ratePerNight: 5200,
  sizeSqm: 25,
  status: "occupied",
  amenities: ["Queen bed", "Desk", "Laundry basket"],
  readinessNote: "Guest in house",
  lastInspectedAt: isoTimestamp(2, 10),
};

export const demoReservation = {
  id: "res-2403",
  code: "MTL-48293",
  token: "mv-3e95c7a24f10",
  guestId: demoGuest.id,
  propertyId: demoProperty.id,
  roomId: demoRoom.id,
  checkIn: todayPlus(0),
  checkOut: todayPlus(4),
  adults: 2,
  children: 0,
  bookingStatus: "confirmed",
  lifecycleStatus: "CONFIRMED",
  paymentStatus: "partial",
  totalAmount: 20800,
  balance: 5200,
  confirmationToken: null,
  pricingSnapshot: null,
  paymentSnapshot: null,
  specialRequests: "",
  additionalGuests: [],
  registrationStatus: "in_progress",
  operationalStatus: "in_progress",
  arrivalConfirmedAt: null,
  checkedInAt: null,
  checkedOutAt: null,
  accessReleasedAt: null,
  notes: "",
  createdAt: isoTimestamp(30, 10),
};

export const demoSeedToken = demoReservation.token;
