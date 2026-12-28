import { NextRequest, NextResponse } from "next/server";
import {
  getBookingByRef,
  getBookingBySessionId,
  updateBooking,
} from "@/lib/bookings-store";
import { verifyPayMongoWebhookSignature } from "@/lib/paymongo";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const webhookSecret = (process.env.PAYMONGO_WEBHOOK_SECRET || "").trim();

    // Enforce HMAC-SHA256 Paymongo-Signature check whenever webhook secret is configured
    if (webhookSecret) {
      const sigHeader = req.headers.get("paymongo-signature");
      const valid = verifyPayMongoWebhookSignature(rawBody, sigHeader, webhookSecret);
      if (!valid) {
        return NextResponse.json(
          { error: "Invalid Paymongo-Signature header." },
          { status: 401 }
        );
      }
    }

    const event = JSON.parse(rawBody);
    const eventType = event?.data?.attributes?.type || "";
    const resource = event?.data?.attributes?.data;
    const resourceId = resource?.id;
    const attrs = resource?.attributes || {};

    if (
      eventType === "checkout_session.payment.paid" ||
      eventType === "payment.paid"
    ) {
      const bookingRefFromMeta =
        attrs?.metadata?.booking_ref ||
        attrs?.reference_number ||
        attrs?.payments?.[0]?.attributes?.metadata?.booking_ref;

      const booking =
        (bookingRefFromMeta ? getBookingByRef(bookingRefFromMeta) : null) ||
        (resourceId ? getBookingBySessionId(resourceId) : null);

      if (booking && booking.status !== "paid") {
        updateBooking(booking.ref, {
          status: "paid",
          paymongoPaymentId: attrs?.payments?.[0]?.id || resourceId,
          paidAt: new Date().toISOString(),
        });
      }
    }

    return NextResponse.json({ received: true, eventType });
  } catch (err) {
    console.error("[OTW PayMongo Webhook Error]", err);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 400 });
  }
}
