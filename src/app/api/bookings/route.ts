import { NextResponse } from "next/server";
import { listBookings } from "@/lib/bookings-store";
import { getPayMongoMode } from "@/lib/paymongo";

export const dynamic = "force-dynamic";

export async function GET() {
  const bookings = listBookings();
  return NextResponse.json({
    mode: getPayMongoMode(),
    count: bookings.length,
    bookings,
  });
}
