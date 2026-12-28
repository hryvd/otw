import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  calculateTripEstimate,
  OTW_SERVICES,
  RESERVATION_FEE_PHP,
} from "@/lib/otw-config";
import {
  createBooking,
  generateBookingRef,
  updateBooking,
} from "@/lib/bookings-store";
import {
  createPayMongoCheckoutSession,
  getPayMongoMode,
} from "@/lib/paymongo";

const CheckoutSchema = z.object({
  serviceId: z.enum(["kanya-kanya", "with-driver", "sundo-hatid", "ganap-gala"]),
  driveMode: z.enum(["self-drive", "with-driver"]),
  pickupLocation: z.string().trim().min(3, "Please enter a pickup location / address."),
  pickupMapLink: z.string().trim().optional().default(""),
  destination: z.string().trim().min(2, "Please enter your destination or trip route."),
  roundTrip: z.boolean().optional().default(true),
  pickupDateTime: z.string().min(8, "Please select pickup date and time."),
  returnDateTime: z.string().min(8, "Please select return date and time."),
  passengers: z.coerce.number().int().min(1).max(17).default(6),
  notes: z.string().trim().max(500).optional().default(""),
  customerName: z.string().trim().min(2, "Please enter your full name."),
  customerPhone: z
    .string()
    .trim()
    .min(7, "Please enter a valid PH mobile number."),
  customerEmail: z.string().trim().email("Please enter a valid email for your e-receipt."),
  customerFacebook: z.string().trim().max(120).optional().default(""),
});

function resolveOrigin(req: NextRequest): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || (process.env.VERCEL ? "https" : "http");
  if (host && !host.startsWith("localhost") && !host.startsWith("127.0.0.1")) {
    return `${proto}://${host}`;
  }
  const configured = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  return `${proto}://${host || "localhost:3000"}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CheckoutSchema.safeParse(body);

    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message || "Please check your booking details.";
      return NextResponse.json(
        { error: firstError, issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const pickupDate = new Date(input.pickupDateTime);
    const returnDate = new Date(input.returnDateTime);
    if (Number.isNaN(pickupDate.getTime()) || Number.isNaN(returnDate.getTime())) {
      return NextResponse.json(
        { error: "Invalid pickup or return date/time format." },
        { status: 400 }
      );
    }
    if (returnDate <= pickupDate) {
      return NextResponse.json(
        { error: "Return date & time must be after your pickup date & time." },
        { status: 400 }
      );
    }

    const service = OTW_SERVICES.find((s) => s.id === input.serviceId)!;
    const estimate = calculateTripEstimate({
      serviceId: input.serviceId,
      driveMode: input.driveMode,
      pickupDateTime: input.pickupDateTime,
      returnDateTime: input.returnDateTime,
    });

    const bookingRef = generateBookingRef();
    const paymentMode = getPayMongoMode();
    const nowIso = new Date().toISOString();
    const origin = resolveOrigin(req);

    const successUrl = `${origin}/booking/success?ref=${encodeURIComponent(bookingRef)}`;
    const cancelUrl = `${origin}/booking/cancelled?ref=${encodeURIComponent(bookingRef)}`;

    createBooking({
      ref: bookingRef,
      createdAt: nowIso,
      updatedAt: nowIso,
      status: "pending_payment",
      paymentMode,
      reservationFeePhp: RESERVATION_FEE_PHP,
      serviceId: input.serviceId,
      driveMode: input.driveMode,
      pickupLocation: input.pickupLocation,
      pickupMapLink: input.pickupMapLink || undefined,
      destination: input.destination,
      roundTrip: input.roundTrip,
      pickupDateTime: input.pickupDateTime,
      returnDateTime: input.returnDateTime,
      passengers: input.passengers,
      notes: input.notes || undefined,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerEmail: input.customerEmail,
      customerFacebook: input.customerFacebook || undefined,
      estimatedTotalPhp: estimate.estimatedTotalPhp,
      balanceOnPickupPhp: estimate.balanceOnPickupPhp,
    });

    // If PayMongo key is missing, route gracefully to interactive demo checkout
    if (paymentMode === "demo") {
      const demoUrl = `${origin}/checkout-demo?ref=${encodeURIComponent(bookingRef)}`;
      updateBooking(bookingRef, { paymongoCheckoutUrl: demoUrl });
      return NextResponse.json({
        bookingRef,
        checkoutUrl: demoUrl,
        mode: "demo",
        reservationFeePhp: RESERVATION_FEE_PHP,
      });
    }

    const driveModeLabel =
      input.driveMode === "with-driver" ? "With OTW Driver" : "Self-Drive (Kanya-Kanya)";

    const session = await createPayMongoCheckoutSession({
      bookingRef,
      serviceLabel: service.title,
      driveModeLabel,
      pickupLocation: input.pickupLocation,
      destination: input.destination,
      pickupDateTime: input.pickupDateTime,
      returnDateTime: input.returnDateTime,
      passengers: input.passengers,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      notes: input.notes,
      successUrl,
      cancelUrl,
    });

    const updated =
      updateBooking(bookingRef, {
        paymongoSessionId: session.sessionId,
        paymongoCheckoutUrl: session.checkoutUrl,
      }) || undefined;

    const response = NextResponse.json({
      bookingRef,
      sessionId: session.sessionId,
      checkoutUrl: session.checkoutUrl,
      mode: paymentMode,
      reservationFeePhp: RESERVATION_FEE_PHP,
    });

    // Store booking snapshot + PayMongo sessionId in an HttpOnly cookie so live verification
    // on /booking/success works seamlessly even across serverless cold starts on Vercel!
    if (updated) {
      response.cookies.set(
        "otw_last_booking",
        Buffer.from(JSON.stringify(updated), "utf8").toString("base64url"),
        {
          httpOnly: true,
          sameSite: "lax",
          secure: origin.startsWith("https://"),
          path: "/",
          maxAge: 60 * 60 * 24,
        }
      );
    }

    return response;
  } catch (err) {
    console.error("[OTW Checkout Error]", err);
    const message =
      err instanceof Error ? err.message : "Could not initialize PayMongo checkout.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
