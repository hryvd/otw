import { NextRequest, NextResponse } from "next/server";
import {
  createBooking,
  getBookingByRef,
  updateBooking,
  type BookingRecord,
} from "@/lib/bookings-store";
import { getPayMongoMode, retrievePayMongoCheckoutSession } from "@/lib/paymongo";

export const dynamic = "force-dynamic";

function readCookieBooking(req: NextRequest, ref: string): BookingRecord | null {
  try {
    const raw = req.cookies.get("otw_last_booking")?.value;
    if (!raw) return null;
    const parsed = JSON.parse(
      Buffer.from(raw, "base64url").toString("utf8")
    ) as BookingRecord;
    if (parsed?.ref?.toUpperCase() === ref.toUpperCase()) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  let booking = getBookingByRef(ref);

  // Restore seamlessly from HttpOnly booking cookie if Vercel spun up a fresh serverless instance
  if (!booking) {
    const fromCookie = readCookieBooking(req, ref);
    if (fromCookie) {
      booking = createBooking(fromCookie);
    }
  }

  if (!booking) {
    return NextResponse.json({ error: "Booking reference not found." }, { status: 404 });
  }

  // Live-verify payment status directly with PayMongo when returning from Checkout
  if (
    booking.status === "pending_payment" &&
    booking.paymongoSessionId &&
    getPayMongoMode() !== "demo"
  ) {
    try {
      const status = await retrievePayMongoCheckoutSession(booking.paymongoSessionId);
      if (status.isPaid) {
        booking =
          updateBooking(booking.ref, {
            status: "paid",
            paymongoPaymentId: status.paymentId,
            paidAt: status.paidAt || new Date().toISOString(),
          }) || {
            ...booking,
            status: "paid",
            paymongoPaymentId: status.paymentId,
            paidAt: status.paidAt || new Date().toISOString(),
          };
      }
    } catch (err) {
      console.warn("[OTW PayMongo Verify Warning]", err);
    }
  }

  const response = NextResponse.json({ booking });
  response.cookies.set(
    "otw_last_booking",
    Buffer.from(JSON.stringify(booking), "utf8").toString("base64url"),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.VERCEL === "1",
      path: "/",
      maxAge: 60 * 60 * 24,
    }
  );
  return response;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  const booking = getBookingByRef(ref);
  if (!booking) {
    return NextResponse.json({ error: "Booking reference not found." }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const action = body?.action;

  if (action === "mark_cancelled") {
    const updated = updateBooking(booking.ref, { status: "cancelled" });
    return NextResponse.json({ booking: updated });
  }

  // Demo-mode simulator completion only allowed when PayMongo key is not configured
  if (action === "complete_demo_payment" && booking.paymentMode === "demo") {
    const updated = updateBooking(booking.ref, {
      status: "paid",
      paymongoPaymentId: `demo_pay_${Date.now()}`,
      paidAt: new Date().toISOString(),
    });
    return NextResponse.json({ booking: updated });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
