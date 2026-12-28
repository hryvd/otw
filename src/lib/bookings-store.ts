import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import type { DriveMode, ServiceId } from "./otw-config";

export type BookingStatus = "pending_payment" | "paid" | "cancelled";

export interface BookingRecord {
  ref: string;
  createdAt: string;
  updatedAt: string;
  status: BookingStatus;
  paymentMode: "paymongo_test" | "paymongo_live" | "demo";
  reservationFeePhp: number;
  paymongoSessionId?: string;
  paymongoCheckoutUrl?: string;
  paymongoPaymentId?: string;
  paidAt?: string;

  // Trip Details
  serviceId: ServiceId;
  driveMode: DriveMode;
  pickupLocation: string;
  pickupMapLink?: string;
  destination: string;
  roundTrip: boolean;
  pickupDateTime: string;
  returnDateTime: string;
  passengers: number;
  notes?: string;

  // Renter Details
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerFacebook?: string;

  // Estimate snapshot
  estimatedTotalPhp: number;
  balanceOnPickupPhp: number;
}

// Use writable /tmp on Vercel serverless functions; local ./data folder during local runs
const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "otw-data")
  : path.join(process.cwd(), "data");
const BOOKINGS_FILE = path.join(DATA_DIR, "bookings.json");

function ensureStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(BOOKINGS_FILE)) {
      fs.writeFileSync(BOOKINGS_FILE, JSON.stringify([], null, 2), "utf8");
    }
  } catch {
    // Graceful no-op if filesystem is unavailable
  }
}

export function listBookings(): BookingRecord[] {
  ensureStore();
  try {
    const raw = fs.readFileSync(BOOKINGS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BookingRecord[]) : [];
  } catch {
    return [];
  }
}

function saveBookings(records: BookingRecord[]) {
  ensureStore();
  try {
    const tmpFile = `${BOOKINGS_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(records, null, 2), "utf8");
    fs.renameSync(tmpFile, BOOKINGS_FILE);
  } catch {
    // Best-effort write on ephemeral serverless containers
  }
}

export function generateBookingRef(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `OTW-${y}${m}${d}-${rand}`;
}

export function createBooking(record: BookingRecord): BookingRecord {
  const all = listBookings();
  all.unshift(record);
  saveBookings(all);
  return record;
}

export function getBookingByRef(ref: string): BookingRecord | null {
  const all = listBookings();
  return all.find((b) => b.ref.toUpperCase() === ref.toUpperCase()) ?? null;
}

export function getBookingBySessionId(sessionId: string): BookingRecord | null {
  const all = listBookings();
  return all.find((b) => b.paymongoSessionId === sessionId) ?? null;
}

export function updateBooking(
  ref: string,
  patch: Partial<BookingRecord>
): BookingRecord | null {
  const all = listBookings();
  const idx = all.findIndex((b) => b.ref.toUpperCase() === ref.toUpperCase());
  if (idx === -1) return null;
  all[idx] = {
    ...all[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  saveBookings(all);
  return all[idx];
}
