import { daysFromToday } from "@/lib/dates";
import type {
  Activity,
  AppData,
  CheckInRecord,
  CheckOutRecord,
  Guest,
  Payment,
  Property,
  Registration,
  Reservation,
  ReservationLifecycleStatus,
  Room,
  RoomBlock,
  RoomType,
  StaffTask,
} from "@/types/domain";

function at(dayOffset: number, hour: number, minute = 0): string {
  const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  return new Date(`${daysFromToday(dayOffset)}T${time}:00+08:00`).toISOString();
}

const properties: Property[] = [
  {
    id: "prop-bgc",
    slug: "the-fern-residences",
    name: "The Fern Residences",
    city: "Taguig",
    province: "Metro Manila",
    address: "12 Villa Fern Street, Bonifacio Global City, Taguig",
    description:
      "Quiet, thoughtfully furnished residences a short walk from BGC's dining and business district.",
    accent: "#334B3B",
    photos: ["Living room", "Kitchen", "Bedroom", "Building entrance"],
    amenities: [
      "Fast Wi-Fi",
      "Air conditioning",
      "Kitchenette",
      "Gym",
      "Parking",
    ],
    houseRules: [
      "Check-in begins at 3:00 PM and check-out is by 11:00 AM.",
      "No smoking inside the unit. Use the designated area on the ground floor.",
      "Quiet hours are observed from 10:00 PM to 7:00 AM.",
      "Outside visitors must be registered in advance.",
    ],
    checkInTime: "15:00",
    checkOutTime: "11:00",
    managerName: "Lena Arboleda",
    managerPhone: "+63 917 555 0142",
    accessInstructions: [
      {
        id: "acc-bgc-lockbox",
        type: "lockbox",
        label: "Key lockbox near the lobby",
        details:
          "The lockbox is mounted beside the concierge desk. Open it with the four-digit code sent after approval, then collect the unit key tagged 2B.",
      },
      {
        id: "acc-bgc-arrival",
        type: "instructions",
        label: "Arrival notes",
        details:
          "Present a valid ID at the concierge and mention The Fern Residences. The concierge can point you to the lockbox.",
      },
    ],
    releaseConditions: {
      requireRegistrationSubmitted: true,
      requireIdentityReviewed: true,
      requirePaymentCleared: true,
      hoursBeforeArrival: 24,
    },
  },
  {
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
    amenities: [
      "Fast Wi-Fi",
      "Air conditioning",
      "Laundry",
      "Elevator",
      "Desk",
    ],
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
          "After approval, the six-digit door code becomes available here.Enter it on the keypad to the left of the unit door.",
      },
    ],
    releaseConditions: {
      requireRegistrationSubmitted: true,
      requireIdentityReviewed: false,
      requirePaymentCleared: true,
      hoursBeforeArrival: 12,
    },
  },
  {
    id: "prop-siargao",
    slug: "salt-and-sail-house",
    name: "Salt & Sail House",
    city: "General Luna",
    province: "Surigao del Norte",
    address: "Sunset Lane, General Luna, Siargao",
    description:
      "A breezy island house with shaded lanai space, five minutes from Cloud 9 and the surf breaks.",
    accent: "#4A6B83",
    photos: ["Lanai", "Garden", "Ocean view", "Common area"],
    amenities: [
      "Fast Wi-Fi",
      "Air conditioning",
      "Outdoor shower",
      "Bike hire",
      "Kitchen",
    ],
    houseRules: [
      "Check-in begins at 2:00 PM and check-out is by 11:00 AM.",
      "Rinse off sand before entering the house.",
      "No loud music after 10:00 PM out of respect for neighbors.",
    ],
    checkInTime: "14:00",
    checkOutTime: "11:00",
    managerName: "Bayani Flores",
    managerPhone: "+63 918 555 0127",
    accessInstructions: [
      {
        id: "acc-siargao-key",
        type: "physical_key",
        label: "Key handover at the caretaker's house",
        details:
          "Collect your key from Kuya Bayani at the blue gate. Bring the booking confirmation shown in your portal.",
      },
    ],
    releaseConditions: {
      requireRegistrationSubmitted: true,
      requireIdentityReviewed: true,
      requirePaymentCleared: false,
      hoursBeforeArrival: 48,
    },
  },
  {
    id: "prop-baguio",
    slug: "pine-terrace",
    name: "Pine Terrace",
    city: "Baguio",
    province: "Benguet",
    address: "18 Pine Terrace Drive, Quezon Hill, Baguio",
    description:
      "A cool hillside stay with mountain views, close to Session Road and Burnham Park.",
    accent: "#C28A3D",
    photos: ["Terrace", "Living area", "Mountain view"],
    amenities: ["Fast Wi-Fi", "Heating", "Kitchenette", "Parking", "Balcony"],
    houseRules: [
      "Check-in begins at 3:00 PM and check-out is by 11:00 AM.",
      "Slippers are appreciated indoors.",
      "Please do not leave food on the terrace overnight.",
    ],
    checkInTime: "15:00",
    checkOutTime: "11:00",
    managerName: "Nora Calle",
    managerPhone: "+63 919 555 0163",
    accessInstructions: [
      {
        id: "acc-baguio-lockbox",
        type: "lockbox",
        label: "Lockbox by the terrace steps",
        details:
          "The lockbox is under the second step. Retrieve the key and return it on departure.",
      },
    ],
    releaseConditions: {
      requireRegistrationSubmitted: true,
      requireIdentityReviewed: false,
      requirePaymentCleared: true,
      hoursBeforeArrival: 24,
    },
  },
];

const rooms: Room[] = [
  {
    id: "room-bgc-1",
    propertyId: "prop-bgc",
    roomTypeId: "rt-bgc-studio",
    name: "2B · Deluxe Studio",
    type: "Studio",
    floor: "2F",
    capacity: 2,
    ratePerNight: 5800,
    sizeSqm: 28,
    status: "occupied",
    amenities: ["Queen bed", "Kitchenette", "Work desk"],
    readinessNote: "Inspected this morning",
    lastInspectedAt: at(0, 8),
  },
  {
    id: "room-bgc-2",
    propertyId: "prop-bgc",
    roomTypeId: "rt-bgc-onebr",
    name: "3A · One-Bedroom",
    type: "One-bedroom",
    floor: "3F",
    capacity: 3,
    ratePerNight: 8200,
    sizeSqm: 42,
    status: "cleaning",
    amenities: ["King bed", "Sofa bed", "Balcony"],
    readinessNote: "Housekeeping in progress",
    lastInspectedAt: at(-1, 15),
  },
  {
    id: "room-bgc-3",
    propertyId: "prop-bgc",
    roomTypeId: "rt-bgc-twin",
    name: "5C · Twin Suite",
    type: "Twin",
    floor: "5F",
    capacity: 2,
    ratePerNight: 6400,
    sizeSqm: 31,
    status: "ready",
    amenities: ["Two single beds", "Work desk"],
    readinessNote: "Ready for arrival",
    lastInspectedAt: at(0, 9),
  },
  {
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
    lastInspectedAt: at(-2, 10),
  },
  {
    id: "room-makati-2",
    propertyId: "prop-makati",
    roomTypeId: "rt-makati-onebr",
    name: "Suite 701",
    type: "One-bedroom",
    floor: "7F",
    capacity: 3,
    ratePerNight: 7600,
    sizeSqm: 38,
    status: "occupied",
    amenities: ["King bed", "Sofa bed", "City view"],
    readinessNote: "Guest in house",
    lastInspectedAt: at(-3, 11),
  },
  {
    id: "room-makati-3",
    propertyId: "prop-makati",
    roomTypeId: "rt-makati-studio",
    name: "Suite 402",
    type: "Studio",
    floor: "4F",
    capacity: 2,
    ratePerNight: 4900,
    sizeSqm: 23,
    status: "cleaning",
    amenities: ["Queen bed", "Desk"],
    readinessNote: "Linen replacement",
    lastInspectedAt: at(-1, 13),
  },
  {
    id: "room-siargao-1",
    propertyId: "prop-siargao",
    roomTypeId: "rt-siargao-garden",
    name: "Surf Room 1",
    type: "Garden room",
    floor: "Ground",
    capacity: 2,
    ratePerNight: 4500,
    sizeSqm: 24,
    status: "ready",
    amenities: ["Queen bed", "Outdoor shower", "Fan"],
    readinessNote: "Ready for arrival",
    lastInspectedAt: at(0, 7),
  },
  {
    id: "room-siargao-2",
    propertyId: "prop-siargao",
    roomTypeId: "rt-siargao-suite",
    name: "Lanai Suite",
    type: "Suite",
    floor: "Ground",
    capacity: 4,
    ratePerNight: 8900,
    sizeSqm: 46,
    status: "maintenance",
    amenities: ["King bed", "Lanai access", "Kitchen"],
    readinessNote: "AC repair scheduled",
    lastInspectedAt: at(-4, 14),
  },
  {
    id: "room-siargao-3",
    propertyId: "prop-siargao",
    roomTypeId: "rt-siargao-garden",
    name: "Surf Room 2",
    type: "Garden room",
    floor: "Ground",
    capacity: 2,
    ratePerNight: 4500,
    sizeSqm: 24,
    status: "ready",
    amenities: ["Two single beds", "Outdoor shower"],
    readinessNote: "Ready for arrival",
    lastInspectedAt: at(-1, 9),
  },
  {
    id: "room-baguio-1",
    propertyId: "prop-baguio",
    roomTypeId: "rt-baguio-suite",
    name: "Pine Suite A",
    type: "Suite",
    floor: "2F",
    capacity: 3,
    ratePerNight: 6200,
    sizeSqm: 35,
    status: "ready",
    amenities: ["Queen bed", "Balcony", "Heater"],
    readinessNote: "Ready for arrival",
    lastInspectedAt: at(0, 8),
  },
  {
    id: "room-baguio-2",
    propertyId: "prop-baguio",
    roomTypeId: "rt-baguio-suite",
    name: "Pine Suite B",
    type: "Suite",
    floor: "2F",
    capacity: 3,
    ratePerNight: 6200,
    sizeSqm: 35,
    status: "cleaning",
    amenities: ["Queen bed", "Balcony", "Heater"],
    readinessNote: "Final linen check",
    lastInspectedAt: at(-1, 12),
  },
  {
    id: "room-baguio-3",
    propertyId: "prop-baguio",
    roomTypeId: "rt-baguio-attic",
    name: "Attic Room",
    type: "Attic",
    floor: "3F",
    capacity: 2,
    ratePerNight: 3900,
    sizeSqm: 20,
    status: "blocked",
    amenities: ["Double bed", "Mountain view"],
    readinessNote: "Blocked for owner use",
    lastInspectedAt: at(-6, 10),
  },
];

const roomBlocks: RoomBlock[] = [
  {
    id: "block-siargao-ac",
    roomId: "room-siargao-2",
    from: daysFromToday(-1),
    to: daysFromToday(7),
    reason: "Air-conditioning repair",
  },
  {
    id: "block-baguio-owner",
    roomId: "room-baguio-3",
    from: daysFromToday(2),
    to: daysFromToday(6),
    reason: "Reserved for owner use",
  },
];

const roomTypes: RoomType[] = [
  {
    id: "rt-bgc-studio",
    propertyId: "prop-bgc",
    name: "Deluxe Studio",
    description:
      "A quiet, light-filled studio with a proper kitchenette and a dedicated work desk. Ideal for a city stay of a few nights.",
    capacity: 2,
    bedConfiguration: "1 queen bed",
    sizeSqm: 28,
    baseRate: 5800,
    amenities: ["Kitchenette", "Work desk", "Air conditioning", "Fast Wi-Fi"],
    photos: ["Studio interior", "Kitchenette", "Work desk"],
  },
  {
    id: "rt-bgc-onebr",
    propertyId: "prop-bgc",
    name: "One-Bedroom Suite",
    description:
      "A separate bedroom, a comfortable living area, and a small balcony overlooking the courtyard. Room for a third guest on the sofa bed.",
    capacity: 3,
    bedConfiguration: "1 king bed + sofa bed",
    sizeSqm: 42,
    baseRate: 8200,
    amenities: ["Balcony", "Sofa bed", "Kitchenette", "Fast Wi-Fi"],
    photos: ["Living area", "Bedroom", "Balcony"],
  },
  {
    id: "rt-bgc-twin",
    propertyId: "prop-bgc",
    name: "Twin Suite",
    description:
      "Two single beds in a calm, practical suite — a good fit for friends or colleagues travelling together.",
    capacity: 2,
    bedConfiguration: "2 single beds",
    sizeSqm: 31,
    baseRate: 6400,
    amenities: [
      "Two single beds",
      "Work desk",
      "Air conditioning",
      "Fast Wi-Fi",
    ],
    photos: ["Twin beds", "Work desk", "Bathroom"],
  },
  {
    id: "rt-makati-studio",
    propertyId: "prop-makati",
    name: "Studio Suite",
    description:
      "A compact serviced suite in walkable San Lorenzo, with a queen bed, desk, and everything you need for a business trip.",
    capacity: 2,
    bedConfiguration: "1 queen bed",
    sizeSqm: 24,
    baseRate: 4900,
    amenities: ["Work desk", "Laundry", "Elevator", "Fast Wi-Fi"],
    photos: ["Studio", "Workspace", "Building lobby"],
  },
  {
    id: "rt-makati-onebr",
    propertyId: "prop-makati",
    name: "One-Bedroom City Suite",
    description:
      "A generous one-bedroom suite with a separate living space and city views. The sofa bed accommodates a third guest.",
    capacity: 3,
    bedConfiguration: "1 king bed + sofa bed",
    sizeSqm: 38,
    baseRate: 7600,
    amenities: ["City view", "Sofa bed", "Work desk", "Fast Wi-Fi"],
    photos: ["Living area", "Bedroom", "City view"],
  },
  {
    id: "rt-siargao-garden",
    propertyId: "prop-siargao",
    name: "Garden Room",
    description:
      "A breezy island room opening onto the garden, a short walk from the surf. Choose a queen bed or two singles.",
    capacity: 2,
    bedConfiguration: "1 queen bed or 2 single beds",
    sizeSqm: 24,
    baseRate: 4500,
    amenities: ["Outdoor shower", "Fan", "Garden access", "Fast Wi-Fi"],
    photos: ["Garden room", "Outdoor shower", "Garden"],
  },
  {
    id: "rt-siargao-suite",
    propertyId: "prop-siargao",
    name: "Lanai Suite",
    description:
      "The largest room at Salt & Sail, with direct lanai access, a kitchen, and space for a family or a small group.",
    capacity: 4,
    bedConfiguration: "1 king bed + daybed",
    sizeSqm: 46,
    baseRate: 8900,
    amenities: ["Lanai access", "Kitchen", "Air conditioning", "Fast Wi-Fi"],
    photos: ["Lanai", "Living area", "Bedroom"],
  },
  {
    id: "rt-baguio-suite",
    propertyId: "prop-baguio",
    name: "Pine Suite",
    description:
      "A warm hillside suite with a private balcony and mountain views, close to Session Road and Burnham Park.",
    capacity: 3,
    bedConfiguration: "1 queen bed",
    sizeSqm: 35,
    baseRate: 6200,
    amenities: ["Balcony", "Heater", "Mountain view", "Fast Wi-Fi"],
    photos: ["Terrace", "Bedroom", "Mountain view"],
  },
  {
    id: "rt-baguio-attic",
    propertyId: "prop-baguio",
    name: "Attic Room",
    description:
      "A cosy attic room for two, tucked under the eaves with a view of the pines. Best suited to lighter luggage.",
    capacity: 2,
    bedConfiguration: "1 double bed",
    sizeSqm: 20,
    baseRate: 3900,
    amenities: ["Mountain view", "Heater", "Fast Wi-Fi"],
    photos: ["Attic room", "Mountain view"],
  },
];

const guests: Guest[] = [
  {
    id: "guest-amara",
    fullName: "Amara Santos",
    email: "amara.santos@example.com",
    phone: "+63 917 201 4410",
    address: "28 Maple Street, Quezon City",
    city: "Quezon City",
    country: "Philippines",
    idType: "Philippine ID",
    idNumber: "**** 4821",
    idSubmittedAt: at(-2, 14),
    createdAt: at(-30, 10),
    tags: ["Returning guest"],
  },
  {
    id: "guest-miguel",
    fullName: "Miguel Torres",
    email: "miguel.torres@example.com",
    phone: "+63 918 442 9012",
    address: "7 Sunrise Drive, Pasig",
    city: "Pasig",
    country: "Philippines",
    idType: "Driver's License",
    idNumber: "**** 1170",
    idSubmittedAt: at(-1, 16),
    createdAt: at(-24, 9),
    tags: ["Verified"],
  },
  {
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
    createdAt: at(-12, 11),
    tags: ["New guest"],
  },
  {
    id: "guest-ethan",
    fullName: "Ethan Villanueva",
    email: "ethan.villanueva@example.com",
    phone: "+63 915 330 8871",
    address: "3 Bayview Road, Cebu City",
    city: "Cebu",
    country: "Philippines",
    idType: "Passport",
    idNumber: "**** 9033",
    idSubmittedAt: at(0, 7),
    createdAt: at(-9, 13),
    tags: [],
  },
  {
    id: "guest-camille",
    fullName: "Camille Dela Cruz",
    email: "camille.delacruz@example.com",
    phone: "+63 927 661 0024",
    address: "19 Rose Street, Antipolo",
    city: "Antipolo",
    country: "Philippines",
    idType: "Philippine ID",
    idNumber: "**** 2256",
    idSubmittedAt: at(-3, 15),
    createdAt: at(-40, 8),
    tags: ["Returning guest", "Verified"],
  },
  {
    id: "guest-josh",
    fullName: "Josh Mendoza",
    email: "josh.mendoza@example.com",
    phone: "+63 908 112 3390",
    address: "5 Orchid Court, Taguig",
    city: "Taguig",
    country: "Philippines",
    idType: null,
    idNumber: null,
    idSubmittedAt: null,
    createdAt: at(-4, 10),
    tags: [],
  },
  {
    id: "guest-yuki",
    fullName: "Yuki Tanaka",
    email: "yuki.tanaka@example.com",
    phone: "+63 917 990 1128",
    address: "2-11 Sakura Cho, Tokyo",
    city: "Tokyo",
    country: "Japan",
    idType: "Passport",
    idNumber: "**** 7712",
    idSubmittedAt: at(-6, 12),
    createdAt: at(-20, 14),
    tags: ["International"],
  },
  {
    id: "guest-daniel",
    fullName: "Daniel Ong",
    email: "daniel.ong@example.com",
    phone: "+63 932 440 7812",
    address: "88 Escolta, Manila",
    city: "Manila",
    country: "Philippines",
    idType: "Philippine ID",
    idNumber: "**** 6390",
    idSubmittedAt: at(-8, 9),
    createdAt: at(-50, 11),
    tags: [],
  },
  {
    id: "guest-mariana",
    fullName: "Mariana Lopez",
    email: "mariana.lopez@example.com",
    phone: "+63 919 553 6701",
    address: "31 Mango Drive, Davao",
    city: "Davao",
    country: "Philippines",
    idType: "Passport",
    idNumber: "**** 1084",
    idSubmittedAt: at(-1, 10),
    createdAt: at(-15, 16),
    tags: ["International"],
  },
  {
    id: "guest-paulo",
    fullName: "Paulo Bautista",
    email: "paulo.bautista@example.com",
    phone: "+63 926 812 4402",
    address: "12 Lilac Street, Caloocan",
    city: "Caloocan",
    country: "Philippines",
    idType: null,
    idNumber: null,
    idSubmittedAt: null,
    createdAt: at(-5, 12),
    tags: [],
  },
  {
    id: "guest-hannah",
    fullName: "Hannah Lim",
    email: "hannah.lim@example.com",
    phone: "+63 917 308 2219",
    address: "9 Camia Road, Parañaque",
    city: "Parañaque",
    country: "Philippines",
    idType: null,
    idNumber: null,
    idSubmittedAt: null,
    createdAt: at(-2, 15),
    tags: [],
  },
  {
    id: "guest-rafael",
    fullName: "Rafael Cruz",
    email: "rafael.cruz@example.com",
    phone: "+63 933 520 1147",
    address: "44 Acacia Avenue, Las Piñas",
    city: "Las Piñas",
    country: "Philippines",
    idType: null,
    idNumber: null,
    idSubmittedAt: null,
    createdAt: at(-18, 9),
    tags: [],
  },
];

interface ReservationSeed {
  id: string;
  code: string;
  token: string;
  guestId: string;
  propertyId: string;
  roomId: string;
  checkInOffset: number;
  checkOutOffset: number;
  adults: number;
  children: number;
  bookingStatus: Reservation["bookingStatus"];
  paymentStatus: Reservation["paymentStatus"];
  totalAmount: number;
  balance: number;
  registrationStatus: Reservation["registrationStatus"];
  operationalStatus: Reservation["operationalStatus"];
  notes?: string;
}

const reservationSeeds: ReservationSeed[] = [
  {
    id: "res-2401",
    code: "MTL-48291",
    token: "mv-7c4a91e38b2d",
    guestId: "guest-amara",
    propertyId: "prop-bgc",
    roomId: "room-bgc-1",
    checkInOffset: 0,
    checkOutOffset: 3,
    adults: 2,
    children: 0,
    bookingStatus: "confirmed",
    paymentStatus: "paid",
    totalAmount: 17400,
    balance: 0,
    registrationStatus: "submitted",
    operationalStatus: "submitted",
    notes: "Late arrival expected around 7 PM.",
  },
  {
    id: "res-2402",
    code: "MTL-48292",
    token: "mv-b82f0d19a7c4",
    guestId: "guest-miguel",
    propertyId: "prop-bgc",
    roomId: "room-bgc-2",
    checkInOffset: 0,
    checkOutOffset: 2,
    adults: 2,
    children: 1,
    bookingStatus: "confirmed",
    paymentStatus: "paid",
    totalAmount: 16400,
    balance: 0,
    registrationStatus: "approved",
    operationalStatus: "ready_for_arrival",
  },
  {
    id: "res-2403",
    code: "MTL-48293",
    token: "mv-3e95c7a24f10",
    guestId: "guest-sophia",
    propertyId: "prop-makati",
    roomId: "room-makati-1",
    checkInOffset: 0,
    checkOutOffset: 4,
    adults: 2,
    children: 0,
    bookingStatus: "confirmed",
    paymentStatus: "partial",
    totalAmount: 20800,
    balance: 5200,
    registrationStatus: "in_progress",
    operationalStatus: "in_progress",
  },
  {
    id: "res-2404",
    code: "MTL-48294",
    token: "mv-f01d6b8c35a2",
    guestId: "guest-ethan",
    propertyId: "prop-siargao",
    roomId: "room-siargao-1",
    checkInOffset: 1,
    checkOutOffset: 5,
    adults: 2,
    children: 0,
    bookingStatus: "confirmed",
    paymentStatus: "paid",
    totalAmount: 18000,
    balance: 0,
    registrationStatus: "under_review",
    operationalStatus: "under_review",
  },
  {
    id: "res-2405",
    code: "MTL-48295",
    token: "mv-a46e2b70d9f8",
    guestId: "guest-camille",
    propertyId: "prop-baguio",
    roomId: "room-baguio-1",
    checkInOffset: 1,
    checkOutOffset: 3,
    adults: 3,
    children: 0,
    bookingStatus: "confirmed",
    paymentStatus: "paid",
    totalAmount: 12400,
    balance: 0,
    registrationStatus: "approved",
    operationalStatus: "ready_for_arrival",
  },
  {
    id: "res-2406",
    code: "MTL-48296",
    token: "mv-d530f8a61c47",
    guestId: "guest-josh",
    propertyId: "prop-bgc",
    roomId: "room-bgc-3",
    checkInOffset: 2,
    checkOutOffset: 5,
    adults: 2,
    children: 0,
    bookingStatus: "confirmed",
    paymentStatus: "pending",
    totalAmount: 19200,
    balance: 19200,
    registrationStatus: "not_started",
    operationalStatus: "not_started",
  },
  {
    id: "res-2407",
    code: "MTL-48297",
    token: "mv-e917c3b5a08d",
    guestId: "guest-yuki",
    propertyId: "prop-makati",
    roomId: "room-makati-2",
    checkInOffset: -2,
    checkOutOffset: 1,
    adults: 2,
    children: 0,
    bookingStatus: "confirmed",
    paymentStatus: "paid",
    totalAmount: 22800,
    balance: 0,
    registrationStatus: "approved",
    operationalStatus: "checked_in",
  },
  {
    id: "res-2408",
    code: "MTL-48298",
    token: "mv-c682a4f10b93",
    guestId: "guest-daniel",
    propertyId: "prop-makati",
    roomId: "room-makati-3",
    checkInOffset: -3,
    checkOutOffset: 0,
    adults: 1,
    children: 0,
    bookingStatus: "completed",
    paymentStatus: "paid",
    totalAmount: 14700,
    balance: 0,
    registrationStatus: "approved",
    operationalStatus: "checked_out",
  },
  {
    id: "res-2409",
    code: "MTL-48299",
    token: "mv-91b7e4c26a05",
    guestId: "guest-mariana",
    propertyId: "prop-siargao",
    roomId: "room-siargao-2",
    checkInOffset: 4,
    checkOutOffset: 8,
    adults: 3,
    children: 1,
    bookingStatus: "confirmed",
    paymentStatus: "paid",
    totalAmount: 35600,
    balance: 0,
    registrationStatus: "submitted",
    operationalStatus: "submitted",
  },
  {
    id: "res-2410",
    code: "MTL-48300",
    token: "mv-05d3fa9c714b",
    guestId: "guest-paulo",
    propertyId: "prop-baguio",
    roomId: "room-baguio-2",
    checkInOffset: 6,
    checkOutOffset: 9,
    adults: 2,
    children: 0,
    bookingStatus: "pending",
    paymentStatus: "partial",
    totalAmount: 18600,
    balance: 9300,
    registrationStatus: "in_progress",
    operationalStatus: "in_progress",
  },
  {
    id: "res-2411",
    code: "MTL-48301",
    token: "mv-7fa92c8401de",
    guestId: "guest-hannah",
    propertyId: "prop-bgc",
    roomId: "room-bgc-1",
    checkInOffset: 9,
    checkOutOffset: 12,
    adults: 2,
    children: 0,
    bookingStatus: "confirmed",
    paymentStatus: "pending",
    totalAmount: 17400,
    balance: 17400,
    registrationStatus: "not_started",
    operationalStatus: "not_started",
  },
  {
    id: "res-2412",
    code: "MTL-48302",
    token: "mv-2c81b6d4f9a3",
    guestId: "guest-rafael",
    propertyId: "prop-makati",
    roomId: "room-makati-1",
    checkInOffset: -9,
    checkOutOffset: -6,
    adults: 2,
    children: 0,
    bookingStatus: "pending",
    paymentStatus: "overdue",
    totalAmount: 15600,
    balance: 15600,
    registrationStatus: "not_started",
    operationalStatus: "expired",
  },
  {
    id: "res-2413",
    code: "MTL-48303",
    token: "mv-6e4d0b83a2f1",
    guestId: "guest-rafael",
    propertyId: "prop-makati",
    roomId: "room-makati-2",
    checkInOffset: 15,
    checkOutOffset: 18,
    adults: 2,
    children: 0,
    bookingStatus: "cancelled",
    paymentStatus: "refunded",
    totalAmount: 22800,
    balance: 0,
    registrationStatus: "not_started",
    operationalStatus: "cancelled",
  },
  {
    id: "res-2414",
    code: "MTL-48304",
    token: "mv-80f5a3c91d26",
    guestId: "guest-sophia",
    propertyId: "prop-bgc",
    roomId: "room-bgc-2",
    checkInOffset: -5,
    checkOutOffset: -2,
    adults: 2,
    children: 0,
    bookingStatus: "completed",
    paymentStatus: "paid",
    totalAmount: 24600,
    balance: 0,
    registrationStatus: "approved",
    operationalStatus: "checked_out",
  },
  {
    id: "res-2415",
    code: "MTL-48305",
    token: "mv-43a7f1e8b0c5",
    guestId: "guest-miguel",
    propertyId: "prop-baguio",
    roomId: "room-baguio-3",
    checkInOffset: 3,
    checkOutOffset: 6,
    adults: 2,
    children: 0,
    bookingStatus: "confirmed",
    paymentStatus: "paid",
    totalAmount: 11700,
    balance: 0,
    registrationStatus: "under_review",
    operationalStatus: "under_review",
  },
  {
    id: "res-2416",
    code: "MTL-48306",
    token: "mv-ba26d0f4c813",
    guestId: "guest-camille",
    propertyId: "prop-siargao",
    roomId: "room-siargao-3",
    checkInOffset: 7,
    checkOutOffset: 10,
    adults: 2,
    children: 0,
    bookingStatus: "confirmed",
    paymentStatus: "paid",
    totalAmount: 13500,
    balance: 0,
    registrationStatus: "approved",
    operationalStatus: "ready_for_arrival",
  },
  {
    id: "res-2417",
    code: "MTL-48307",
    token: "mv-fd39a8120b6e",
    guestId: "guest-hannah",
    propertyId: "prop-bgc",
    roomId: "room-bgc-1",
    checkInOffset: 1,
    checkOutOffset: 4,
    adults: 2,
    children: 0,
    bookingStatus: "pending",
    paymentStatus: "pending",
    totalAmount: 17400,
    balance: 17400,
    registrationStatus: "not_started",
    operationalStatus: "not_started",
    notes: "Potential overlap with MTL-48291 — needs review.",
  },
];

function lifecycleFor(seed: ReservationSeed): ReservationLifecycleStatus {
  if (
    seed.bookingStatus === "cancelled" ||
    seed.operationalStatus === "cancelled"
  ) {
    return "CANCELLED";
  }
  if (seed.operationalStatus === "expired") {
    return "EXPIRED";
  }
  if (seed.operationalStatus === "checked_out") {
    return "CHECKED_OUT";
  }
  if (seed.operationalStatus === "checked_in") {
    return "CHECKED_IN";
  }
  if (seed.bookingStatus === "pending") {
    return "PENDING_PAYMENT";
  }
  return "CONFIRMED";
}

const reservations: Reservation[] = reservationSeeds.map((seed, index) => ({
  id: seed.id,
  code: seed.code,
  token: seed.token,
  guestId: seed.guestId,
  propertyId: seed.propertyId,
  roomId: seed.roomId,
  checkIn: daysFromToday(seed.checkInOffset),
  checkOut: daysFromToday(seed.checkOutOffset),
  adults: seed.adults,
  children: seed.children,
  bookingStatus: seed.bookingStatus,
  lifecycleStatus: lifecycleFor(seed),
  paymentStatus: seed.paymentStatus,
  totalAmount: seed.totalAmount,
  balance: seed.balance,
  confirmationToken: null,
  pricingSnapshot: null,
  paymentSnapshot: null,
  specialRequests: seed.notes ?? "",
  additionalGuests: [],
  registrationStatus: seed.registrationStatus,
  operationalStatus: seed.operationalStatus,
  arrivalConfirmedAt:
    seed.operationalStatus === "checked_in" ||
    seed.operationalStatus === "checked_out"
      ? at(seed.checkInOffset, 15)
      : null,
  checkedInAt:
    seed.operationalStatus === "checked_in" ||
    seed.operationalStatus === "checked_out"
      ? at(seed.checkInOffset, 15, 12)
      : null,
  checkedOutAt:
    seed.operationalStatus === "checked_out"
      ? at(seed.checkOutOffset, 10, 45)
      : null,
  accessReleasedAt:
    seed.operationalStatus === "ready_for_arrival" ||
    seed.operationalStatus === "checked_in" ||
    seed.operationalStatus === "checked_out"
      ? at(seed.checkInOffset - 1, 18)
      : null,
  notes: seed.notes ?? "",
  createdAt: at(-30 + index, 10),
}));

const idTypes = ["Philippine ID", "Driver's License", "Passport"];

const registrations: Registration[] = reservations
  .filter((reservation) => reservation.registrationStatus !== "not_started")
  .map((reservation, index) => {
    const guest =
      guests.find((item) => item.id === reservation.guestId) ?? guests[0];
    const submitted = reservation.registrationStatus !== "in_progress";
    return {
      id: `reg-${reservation.id}`,
      reservationId: reservation.id,
      token: reservation.token,
      primaryGuest: {
        fullName: guest.fullName,
        email: guest.email,
        phone: guest.phone,
        address: guest.address,
        city: guest.city,
        country: guest.country,
        emergencyContact: "+63 917 100 2200",
      },
      occupants:
        reservation.adults > 1
          ? [
              {
                id: `occ-${index}-1`,
                fullName: `${guest.fullName.split(" ")[0]} Companion`,
                relationship: "Partner",
              },
            ]
          : [],
      identification: {
        type: guest.idType ?? idTypes[index % idTypes.length],
        number: guest.idNumber ?? "Not provided yet",
        documentName: submitted
          ? `${guest.fullName.replaceAll(" ", "-")}-id.pdf`
          : "",
        notes: "",
      },
      agreements: {
        houseRules: submitted,
        propertyPolicies: submitted,
        terms: submitted,
        privacy: submitted,
      },
      status: reservation.registrationStatus,
      submittedAt: submitted ? at(-1, 16) : null,
      updatedAt: at(-1, 16),
      reviewNote:
        reservation.registrationStatus === "under_review"
          ? "ID image is slightly cropped. Requesting a clearer photo."
          : null,
    } satisfies Registration;
  });

const payments: Payment[] = reservations
  .filter((reservation) => reservation.paymentStatus !== "overdue")
  .map((reservation, index) => {
    const status = reservation.paymentStatus;
    return {
      id: `pay-${reservation.id}`,
      reservationId: reservation.id,
      amount:
        status === "partial"
          ? reservation.totalAmount - reservation.balance
          : status === "refunded"
            ? 0
            : reservation.totalAmount,
      method: (["GCash", "Maya", "Bank transfer", "Card"] as const)[index % 4],
      status,
      paidAt: at(-4 - index, 11),
      reference: `PAY-${24000 + index}`,
      refundedAmount: status === "refunded" ? reservation.totalAmount : 0,
    } satisfies Payment;
  });

const checkIns: CheckInRecord[] = reservations
  .filter(
    (reservation) =>
      reservation.operationalStatus === "checked_in" ||
      reservation.operationalStatus === "checked_out",
  )
  .map((reservation) => ({
    id: `cin-${reservation.id}`,
    reservationId: reservation.id,
    confirmedAt: reservation.checkedInAt ?? at(0, 15),
    confirmedBy: "Front desk · J. Reyes",
    method: "Mobile link",
    accessReleased: true,
    notes: "Arrival confirmed on site.",
  }));

const checkOuts: CheckOutRecord[] = reservations
  .filter((reservation) => reservation.operationalStatus === "checked_out")
  .map((reservation) => ({
    id: `cout-${reservation.id}`,
    reservationId: reservation.id,
    completedAt: reservation.checkedOutAt ?? at(0, 11),
    completedBy: "Front desk · J. Reyes",
    inventoryConfirmed: true,
    notes: "Room returned on time. No damages reported.",
  }));

const activities: Activity[] = [
  {
    id: "act-1",
    title: "Registration submitted",
    description: "Amara Santos completed the pre-arrival form.",
    type: "registration",
    at: at(0, 7, 40),
    reservationId: "res-2401",
  },
  {
    id: "act-2",
    title: "Room ready",
    description: "2B · Deluxe Studio marked ready at The Fern Residences.",
    type: "housekeeping",
    at: at(0, 8, 15),
  },
  {
    id: "act-3",
    title: "Payment received",
    description: "₱15,600 partial payment for MTL-48293.",
    type: "payment",
    at: at(0, 9, 5),
    reservationId: "res-2403",
  },
  {
    id: "act-4",
    title: "Arrival confirmed",
    description: "Yuki Tanaka checked in at San Lorenzo Suites.",
    type: "arrival",
    at: at(0, 10, 22),
    reservationId: "res-2407",
  },
  {
    id: "act-5",
    title: "ID needs review",
    description: "Ethan Villanueva submitted a cropped ID image.",
    type: "registration",
    at: at(0, 11, 10),
    reservationId: "res-2404",
  },
  {
    id: "act-6",
    title: "Check-out completed",
    description: "Daniel Ong departed from Suite 402.",
    type: "checkout",
    at: at(0, 10, 48),
    reservationId: "res-2408",
  },
  {
    id: "act-7",
    title: "Access instructions released",
    description: "Key details shared with Miguel Torres.",
    type: "arrival",
    at: at(-1, 18, 30),
    reservationId: "res-2402",
  },
];

const tasks: StaffTask[] = [
  {
    id: "task-1",
    title: "Final linen check",
    type: "housekeeping",
    status: "in_progress",
    assignee: "Nora Calle",
    roomId: "room-baguio-2",
    dueAt: at(0, 13),
  },
  {
    id: "task-2",
    title: "AC inspection",
    type: "maintenance",
    status: "pending",
    assignee: "Bayani Flores",
    roomId: "room-siargao-2",
    dueAt: at(1, 10),
  },
  {
    id: "task-3",
    title: "Prepare arrival basket",
    type: "assistance",
    status: "pending",
    assignee: "Lena Arboleda",
    roomId: "room-bgc-2",
    dueAt: at(0, 14),
  },
  {
    id: "task-4",
    title: "Deep clean after departure",
    type: "housekeeping",
    status: "pending",
    assignee: "Rica Medina",
    roomId: "room-makati-3",
    dueAt: at(0, 16),
  },
  {
    id: "task-5",
    title: "Verify lockbox code",
    type: "maintenance",
    status: "done",
    assignee: "Lena Arboleda",
    roomId: "room-bgc-3",
    dueAt: at(0, 9),
  },
];

export function createSeedData(): AppData {
  return {
    properties,
    roomTypes,
    rooms,
    guests,
    registrations,
    reservations,
    payments,
    checkIns,
    checkOuts,
    activities,
    tasks,
    bookingHolds: [],
    roomBlocks,
    bookingAttempts: [],
    paymentTransactions: [],
    settings: {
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
    },
  };
}

function registrationPriority(status: string): number {
  return ["not_started", "in_progress"].includes(status) ? 0 : 1;
}

export const demoTokens = reservations
  .filter(
    (reservation) =>
      !["cancelled", "expired"].includes(reservation.operationalStatus),
  )
  .map((reservation) => ({
    token: reservation.token,
    code: reservation.code,
    guestName:
      guests.find((guest) => guest.id === reservation.guestId)?.fullName ?? "",
    registrationStatus: reservation.registrationStatus,
    operationalStatus: reservation.operationalStatus,
  }))
  .toSorted(
    (a, b) =>
      registrationPriority(a.registrationStatus) -
      registrationPriority(b.registrationStatus),
  );
