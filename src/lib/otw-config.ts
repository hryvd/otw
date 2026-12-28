export type ServiceId =
  | "kanya-kanya"
  | "with-driver"
  | "sundo-hatid"
  | "ganap-gala";

export type DriveMode = "self-drive" | "with-driver";

export interface OtwService {
  id: ServiceId;
  title: string;
  subtitle: string;
  tagline: string;
  description: string;
  accent: string;
  shadow: string;
  textColor: string;
  defaultDriveMode: DriveMode;
  lockDriveMode?: boolean;
  startingEstimate: number;
  estimateUnit: string;
  highlights: string[];
}

export const RESERVATION_FEE_PHP = 100;
export const RESERVATION_FEE_CENTAVOS = 10000;

export const OTW_CONTACT = {
  phoneRaw: process.env.NEXT_PUBLIC_OTW_PHONE || "+639628258762",
  phoneDisplay: process.env.NEXT_PUBLIC_OTW_PHONE_DISPLAY || "+63 962 825 8762",
  facebookUrl: process.env.NEXT_PUBLIC_OTW_FACEBOOK || "https://www.facebook.com/",
};

export const OTW_SERVICES: OtwService[] = [
  {
    id: "kanya-kanya",
    title: "kanya kanya",
    subtitle: "Self-Drive Rental",
    tagline: "Ikaw ang driver, ikaw ang bahala sa daan.",
    description:
      "Full freedom sa road trip with barkada or family. Clean, well-maintained Mitsubishi L300 ready for your itinerary.",
    accent: "#00FF78",
    shadow: "#00994A",
    textColor: "#07090D",
    defaultDriveMode: "self-drive",
    lockDriveMode: false,
    startingEstimate: 2500,
    estimateUnit: "/ 24 hrs",
    highlights: ["Valid Driver's License + 1 Gov't ID", "Full-tank turnover", "Up to 15–17 pax"],
  },
  {
    id: "with-driver",
    title: "with driver",
    subtitle: "Chauffeur-Driven",
    tagline: "Chill ka lang, kami na ang magmamaneho.",
    description:
      "Sit back, play your playlist, and enjoy the ride. Experienced, courteous OTW driver who knows Luzon routes inside out.",
    accent: "#00D5FF",
    shadow: "#007A93",
    textColor: "#07090D",
    defaultDriveMode: "with-driver",
    lockDriveMode: false,
    startingEstimate: 3500,
    estimateUnit: "/ day",
    highlights: ["Professional OTW driver", "Zero parking stress", "Door-to-door pickup"],
  },
  {
    id: "sundo-hatid",
    title: "sundo’t hatid",
    subtitle: "Airport & Port Transfer",
    tagline: "Airport man o port, on the way na kami.",
    description:
      "NAIA Terminals 1–4, Clark, Batangas Port, or bus terminals. Huge space for balikbayan boxes and the whole welcoming crew.",
    accent: "#FFB000",
    shadow: "#9A6A00",
    textColor: "#07090D",
    defaultDriveMode: "with-driver",
    lockDriveMode: false,
    startingEstimate: 1800,
    estimateUnit: "/ trip",
    highlights: ["Flight-aware pickup buffer", "Fits big luggage & boxes", "24/7 dispatch"],
  },
  {
    id: "ganap-gala",
    title: "ganap & gala",
    subtitle: "Events, Tours & Outings",
    tagline: "Kasal, tour, o company outing? G kami diyan.",
    description:
      "Beach weekends, Tagaytay food trips, Baguio retreats, bridal entourage, or team-building shuttles — isang booking lang.",
    accent: "#FFFFFF",
    shadow: "#8A93A3",
    textColor: "#07090D",
    defaultDriveMode: "with-driver",
    lockDriveMode: false,
    startingEstimate: 3800,
    estimateUnit: "/ package",
    highlights: ["Multi-stop itinerary friendly", "Dual super-cold AC", "Group-ready seating"],
  },
];

export const QUICK_PICKUP_SPOTS = [
  "NAIA Terminal 1 / 2 / 3 / 4",
  "MOA / Pasay / Makati",
  "BGC / Taguig",
  "Quezon City / Cubao",
  "Alabang / Cavite / Laguna",
  "Batangas Port",
];

export const QUICK_DESTINATIONS = [
  "Tagaytay / Nasugbu Beach",
  "Batangas (Laiya / Anilao)",
  "La Union / Zambales",
  "Baguio City",
  "Metro Manila City Tour",
  "NAIA Airport Drop-off",
];

export const VEHICLE_SPECS = [
  { label: "Unit", value: "Mitsubishi L300 FB", detail: "Signature OTW Livery" },
  { label: "Seating", value: "15 – 17 Pax", detail: "Spacious Barkada Bench" },
  { label: "Engine", value: "2.2L Turbo Diesel", detail: "Euro-4 Fuel Efficient" },
  { label: "Cooling", value: "Dual Cold Aircon", detail: "Front + Rear Cabin Blowers" },
  { label: "Cargo", value: "XL Luggage Room", detail: "Balikbayan Boxes & Gear" },
  { label: "Condition", value: "Sanitized & Checked", detail: "Road-Ready Every Dispatch" },
];

export interface EstimateResult {
  days: number;
  hours: number;
  estimatedRentalPhp: number;
  driverFeePhp: number;
  estimatedTotalPhp: number;
  balanceOnPickupPhp: number;
  reservationFeePhp: number;
}

export function calculateTripEstimate(params: {
  serviceId: ServiceId;
  driveMode: DriveMode;
  pickupDateTime: string;
  returnDateTime: string;
}): EstimateResult {
  const start = new Date(params.pickupDateTime);
  const end = new Date(params.returnDateTime);
  const diffMs = Math.max(0, end.getTime() - start.getTime());
  const rawHours = diffMs > 0 ? Math.max(4, Math.ceil(diffMs / (1000 * 60 * 60))) : 24;
  const days = Math.max(1, Math.ceil(rawHours / 24));

  let baseVehicleRate = 2500 * days;
  if (params.serviceId === "sundo-hatid" && rawHours <= 8) {
    baseVehicleRate = 1500;
  } else if (rawHours <= 12) {
    baseVehicleRate = 1800;
  } else if (params.serviceId === "ganap-gala") {
    baseVehicleRate = 2800 * days;
  }

  const driverFeePhp =
    params.driveMode === "with-driver"
      ? params.serviceId === "sundo-hatid" && rawHours <= 8
        ? 500
        : 1000 * days
      : 0;

  const estimatedTotalPhp = baseVehicleRate + driverFeePhp;
  const balanceOnPickupPhp = Math.max(0, estimatedTotalPhp - RESERVATION_FEE_PHP);

  return {
    days,
    hours: rawHours,
    estimatedRentalPhp: baseVehicleRate,
    driverFeePhp,
    estimatedTotalPhp,
    balanceOnPickupPhp,
    reservationFeePhp: RESERVATION_FEE_PHP,
  };
}

export function formatPhp(amount: number): string {
  return `₱${amount.toLocaleString("en-PH")}`;
}
