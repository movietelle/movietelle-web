import type { AppData } from "@/types/domain";

export function defaultWorkspaceSettings(): AppData["settings"] {
  return {
    propertyName: "Movietelle Portfolio",
    supportEmail: "stay@movietelle.example",
    supportPhone: "+63 917 555 0100",
    requireIdUpload: true,
    autoReleaseAccess: false,
    registrationReminderHours: 48,
    checkOutReminderHours: 24,
    notifications: {
      newRegistration: true,
      arrival: true,
      payment: true,
      housekeeping: false,
    },
    depositPolicy: "percentage",
    depositValue: 30,
    holdMinutes: 15,
    taxRatePercent: 12,
    cancellationPolicy:
      "Free cancellation until 48 hours before check-in. After that, the first night is non-refundable. Contact the property directly for changes.",
  };
}

export function emptyAppData(): AppData {
  return {
    properties: [],
    roomTypes: [],
    rooms: [],
    guests: [],
    registrations: [],
    reservations: [],
    payments: [],
    checkIns: [],
    checkOuts: [],
    activities: [],
    tasks: [],
    bookingHolds: [],
    roomBlocks: [],
    bookingAttempts: [],
    paymentTransactions: [],
    settings: defaultWorkspaceSettings(),
  };
}
