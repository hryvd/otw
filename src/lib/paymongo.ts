import crypto from "node:crypto";
import { RESERVATION_FEE_CENTAVOS } from "./otw-config";

const PAYMONGO_API_BASE = "https://api.paymongo.com/v1";

export type PayMongoMode = "paymongo_live" | "paymongo_test" | "demo";

export function getPayMongoSecretKey(): string {
  return (process.env.PAYMONGO_SECRET_KEY || "").trim();
}

export function getPayMongoMode(): PayMongoMode {
  const key = getPayMongoSecretKey();
  if (key.startsWith("sk_live_")) return "paymongo_live";
  if (key.startsWith("sk_test_")) return "paymongo_test";
  return "demo";
}

function getAuthHeader(secretKey: string): string {
  const encoded = Buffer.from(`${secretKey}:`).toString("base64");
  return `Basic ${encoded}`;
}

export interface CreateCheckoutParams {
  bookingRef: string;
  serviceLabel: string;
  driveModeLabel: string;
  pickupLocation: string;
  destination: string;
  pickupDateTime: string;
  returnDateTime: string;
  passengers: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notes?: string;
  successUrl: string;
  cancelUrl: string;
}

export interface PayMongoCheckoutResult {
  sessionId: string;
  checkoutUrl: string;
  paymentIntentId?: string;
}

const DEFAULT_PAYMENT_METHODS = [
  "gcash",
  "paymaya",
  "qrph",
  "card",
  "grab_pay",
];

const FALLBACK_PAYMENT_METHODS = ["gcash", "paymaya", "card"];

async function postCheckoutSession(
  secretKey: string,
  payload: Record<string, unknown>
) {
  const res = await fetch(`${PAYMONGO_API_BASE}/checkout_sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: getAuthHeader(secretKey),
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
}

export async function createPayMongoCheckoutSession(
  params: CreateCheckoutParams
): Promise<PayMongoCheckoutResult> {
  const secretKey = getPayMongoSecretKey();
  if (!secretKey) {
    throw new Error("PAYMONGO_SECRET_KEY is not configured.");
  }

  const isHttpsSuccess = params.successUrl.startsWith("https://");
  const isHttpsCancel = params.cancelUrl.startsWith("https://");

  const buildPayload = (methods: string[]) => ({
    data: {
      attributes: {
        send_email_receipt: true,
        show_description: true,
        show_line_items: true,
        reference_number: params.bookingRef,
        description: `OTW Mitsubishi L300 Reservation (${params.serviceLabel} • ${params.driveModeLabel}) — Pickup: ${params.pickupLocation}`,
        billing: {
          name: params.customerName,
          email: params.customerEmail,
          phone: params.customerPhone,
        },
        line_items: [
          {
            currency: "PHP",
            amount: RESERVATION_FEE_CENTAVOS, // ₱100.00 = 10000 centavos
            name: `OTW Ride Reservation Fee (${params.bookingRef})`,
            description: `Mitsubishi L300 • ${params.serviceLabel} (${params.driveModeLabel}) • Deductible from trip balance`,
            quantity: 1,
          },
        ],
        payment_method_types: methods,
        ...(isHttpsSuccess ? { success_url: params.successUrl } : {}),
        ...(isHttpsCancel ? { cancel_url: params.cancelUrl } : {}),
        metadata: {
          booking_ref: params.bookingRef,
          service: params.serviceLabel,
          drive_mode: params.driveModeLabel,
          pickup_location: params.pickupLocation.slice(0, 120),
          destination: params.destination.slice(0, 120),
          pickup_datetime: params.pickupDateTime,
          return_datetime: params.returnDateTime,
          passengers: String(params.passengers),
          customer_phone: params.customerPhone,
          notes: (params.notes || "").slice(0, 120),
        },
      },
    },
  });

  // Try full PH payment method suite first; gracefully fall back if merchant hasn't enabled qrph/grab_pay
  let attempt = await postCheckoutSession(
    secretKey,
    buildPayload(DEFAULT_PAYMENT_METHODS)
  );

  if (!attempt.ok && attempt.status === 400) {
    const errText = JSON.stringify(attempt.json || "").toLowerCase();
    if (errText.includes("payment_method") || errText.includes("qrph") || errText.includes("grab_pay")) {
      attempt = await postCheckoutSession(
        secretKey,
        buildPayload(FALLBACK_PAYMENT_METHODS)
      );
    }
  }

  if (!attempt.ok) {
    const detail =
      attempt.json?.errors?.[0]?.detail ||
      `PayMongo returned HTTP ${attempt.status}`;
    throw new Error(`PayMongo Checkout error: ${detail}`);
  }

  const data = attempt.json?.data;
  const attrs = data?.attributes;
  if (!data?.id || !attrs?.checkout_url) {
    throw new Error("PayMongo response did not include checkout_url.");
  }

  return {
    sessionId: data.id,
    checkoutUrl: attrs.checkout_url,
    paymentIntentId: attrs.payment_intent?.id,
  };
}

export interface PayMongoSessionStatus {
  sessionId: string;
  isPaid: boolean;
  paymentStatus: string;
  paymentId?: string;
  paidAt?: string;
}

export async function retrievePayMongoCheckoutSession(
  sessionId: string
): Promise<PayMongoSessionStatus> {
  const secretKey = getPayMongoSecretKey();
  if (!secretKey) {
    throw new Error("PAYMONGO_SECRET_KEY is not configured.");
  }

  const res = await fetch(`${PAYMONGO_API_BASE}/checkout_sessions/${sessionId}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: getAuthHeader(secretKey),
    },
    cache: "no-store",
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      json?.errors?.[0]?.detail || `Failed to verify PayMongo session (${res.status})`
    );
  }

  const attrs = json?.data?.attributes || {};
  const payments = Array.isArray(attrs.payments) ? attrs.payments : [];
  const paymentIntentStatus = attrs.payment_intent?.attributes?.status;
  const paidPayment = payments.find(
    (p: { attributes?: { status?: string } }) => p?.attributes?.status === "paid"
  );

  const isPaid =
    Boolean(paidPayment) ||
    paymentIntentStatus === "succeeded" ||
    attrs.status === "paid" ||
    attrs.payment_status === "paid";

  return {
    sessionId,
    isPaid,
    paymentStatus: isPaid
      ? "paid"
      : paymentIntentStatus || attrs.status || "pending",
    paymentId: paidPayment?.id || attrs.payment_intent?.id,
    paidAt: paidPayment?.attributes?.paid_at
      ? new Date(paidPayment.attributes.paid_at * 1000).toISOString()
      : isPaid
      ? new Date().toISOString()
      : undefined,
  };
}

export function verifyPayMongoWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string
): boolean {
  if (!signatureHeader || !webhookSecret) return false;
  const parts: Record<string, string> = {};
  for (const segment of signatureHeader.split(",")) {
    const [k, v] = segment.split("=", 2);
    if (k && v) parts[k.trim()] = v.trim();
  }

  const timestamp = parts.t;
  const isLive = getPayMongoMode() === "paymongo_live";
  const expectedSig = isLive ? parts.li : parts.te;
  if (!timestamp || !expectedSig) return false;

  const computed = crypto
    .createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  const bufA = Buffer.from(computed, "hex");
  const bufB = Buffer.from(expectedSig, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
