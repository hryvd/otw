"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { BookingRecord } from "@/lib/bookings-store";
import { formatPhp, OTW_CONTACT, OTW_SERVICES } from "@/lib/otw-config";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquare,
  Navigation,
  Printer,
  RefreshCw,
  UserCheck,
  Users,
} from "lucide-react";

function formatDateTimeReadable(val: string) {
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const ref = searchParams.get("ref") || "";

  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadBooking = useCallback(async () => {
    if (!ref) {
      setError("Missing booking reference.");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(ref)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not find this reservation.");
      } else {
        setBooking(data.booking);
        setError(null);
      }
    } catch {
      setError("Network error while verifying your reservation.");
    } finally {
      setLoading(false);
    }
  }, [ref]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#07090D] p-6 text-white">
        <Loader2 className="h-10 w-10 animate-spin text-[#00FF78]" />
        <p className="text-sm font-semibold text-[#C9D3E0]">
          Verifying your ₱100 PayMongo reservation...
        </p>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#07090D] p-6 text-center text-white">
        <img
          src="/brand/otw-logo-dark-bg.svg"
          alt="OTW"
          className="mb-6 h-12 w-auto"
        />
        <h1 className="text-2xl font-extrabold">Booking Not Found</h1>
        <p className="mt-2 max-w-md text-sm text-[#C9D3E0]">
          {error || "We could not locate that booking reference."}
        </p>
        <Link
          href="/"
          className="otw-btn-green mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to OTW Home
        </Link>
      </div>
    );
  }

  const svc = OTW_SERVICES.find((s) => s.id === booking.serviceId);
  const isPaid = booking.status === "paid";
  const driveLabel =
    booking.driveMode === "with-driver" ? "With OTW Driver" : "Self-Drive (Kanya-Kanya)";

  const summaryText = [
    `OTW RIDE RESERVATION (${booking.ref})`,
    `Status: ${isPaid ? "PAID ₱100 Reservation via PayMongo" : "Pending Payment Verification"}`,
    `Service: ${svc?.title || booking.serviceId} (${driveLabel})`,
    `Pickup: ${booking.pickupLocation}`,
    `Destination: ${booking.destination} (${booking.roundTrip ? "Round-Trip" : "One-Way"})`,
    `Borrow Start: ${formatDateTimeReadable(booking.pickupDateTime)}`,
    `Return: ${formatDateTimeReadable(booking.returnDateTime)}`,
    `Passengers: ${booking.passengers} pax`,
    `Name: ${booking.customerName} (${booking.customerPhone})`,
    booking.notes ? `Notes: ${booking.notes}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard denial
    }
  };

  return (
    <div className="min-h-screen bg-[#07090D] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-3xl">
        {/* Top bar */}
        <div className="mb-6 flex items-center justify-between print:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#C9D3E0] transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to OTW</span>
          </Link>
          <img
            src="/brand/otw-logo-dark-bg.svg"
            alt="OTW Logo"
            className="h-8 w-auto"
          />
        </div>

        {/* Main Voucher Card */}
        <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#121821] shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <div className="grid h-2.5 grid-cols-3">
            <div className="bg-[#00FF78]" />
            <div className="bg-[#00D5FF]" />
            <div className="bg-[#FFB000]" />
          </div>

          <div className="p-6 sm:p-9">
            {/* Status Header */}
            <div className="flex flex-col items-start justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center">
              <div>
                <div
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                    isPaid
                      ? "bg-[#00FF78]/15 text-[#00FF78]"
                      : "bg-[#FFB000]/15 text-[#FFB000]"
                  }`}
                >
                  {isPaid ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>₱100 RESERVATION CONFIRMED</span>
                    </>
                  ) : (
                    <>
                      <Clock className="h-4 w-4" />
                      <span>PAYMENT PENDING / VERIFYING</span>
                    </>
                  )}
                </div>
                <h1 className="mt-3 text-3xl font-extrabold text-white">
                  {isPaid ? "G na ang lakad mo!" : "Checking Payment Status"}
                </h1>
                <p className="mt-1 text-sm text-[#C9D3E0]">
                  Booking Reference:{" "}
                  <span className="font-mono text-base font-extrabold text-[#00D5FF]">
                    {booking.ref}
                  </span>
                </p>
              </div>

              <img
                src="/brand/l300-hero-render.png"
                alt="OTW Mitsubishi L300"
                className="h-20 w-36 object-contain"
              />
            </div>

            {!isPaid && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FFB000]/35 bg-[#FFB000]/10 p-4 text-xs text-[#FFE5A3]">
                <span>
                  Still waiting for PayMongo confirmation? Click refresh to check again, or
                  re-open checkout.
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={loadBooking}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB000] px-4 py-1.5 font-extrabold text-[#07090D]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh Status
                  </button>
                  {booking.paymongoCheckoutUrl && (
                    <a
                      href={booking.paymongoCheckoutUrl}
                      className="rounded-full border border-[#FFB000]/50 px-4 py-1.5 font-bold text-[#FFB000]"
                    >
                      Pay Now
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Details Grid */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#07090D] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00FF78]">
                  <MapPin className="h-3.5 w-3.5" /> Pickup Location
                </div>
                <div className="mt-1.5 text-sm font-bold text-white">
                  {booking.pickupLocation}
                </div>
                {booking.pickupMapLink && (
                  <a
                    href={booking.pickupMapLink}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#00D5FF] hover:underline"
                  >
                    Open Map Pin <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#07090D] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FFB000]">
                  <Navigation className="h-3.5 w-3.5" /> Destination
                </div>
                <div className="mt-1.5 text-sm font-bold text-white">
                  {booking.destination}
                </div>
                <div className="mt-1 text-xs text-[#C9D3E0]">
                  {booking.roundTrip ? "Round-Trip (Balikan)" : "One-Way Drop-off"}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#07090D] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00D5FF]">
                  <CalendarClock className="h-3.5 w-3.5" /> Borrow Schedule
                </div>
                <div className="mt-1.5 text-xs text-[#C9D3E0]">
                  <div>
                    <strong className="text-white">Pickup:</strong>{" "}
                    {formatDateTimeReadable(booking.pickupDateTime)}
                  </div>
                  <div className="mt-1">
                    <strong className="text-white">Return:</strong>{" "}
                    {formatDateTimeReadable(booking.returnDateTime)}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#07090D] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/70">
                  <UserCheck className="h-3.5 w-3.5 text-[#00FF78]" /> Service &amp; Crew
                </div>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <span className="rounded-full bg-[#00FF78] px-2.5 py-0.5 text-xs font-extrabold text-[#07090D]">
                    {svc?.title || booking.serviceId}
                  </span>
                  <span className="rounded-full bg-[#00D5FF]/20 px-2.5 py-0.5 text-xs font-bold text-[#00D5FF]">
                    {driveLabel}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-xs text-[#C9D3E0]">
                  <Users className="h-3.5 w-3.5" />
                  <span>{booking.passengers} passengers · White Mitsubishi L300</span>
                </div>
              </div>
            </div>

            {/* Renter & Payment Summary */}
            <div className="mt-6 rounded-2xl border border-white/10 bg-[#07090D] p-5">
              <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                <div>
                  <div className="font-bold uppercase tracking-wider text-white/50">
                    Booked By
                  </div>
                  <div className="mt-1 text-sm font-extrabold text-white">
                    {booking.customerName}
                  </div>
                  <div className="text-[#C9D3E0]">{booking.customerPhone}</div>
                  <div className="text-[#C9D3E0]">{booking.customerEmail}</div>
                  {booking.customerFacebook && (
                    <div className="text-[#00D5FF]">FB: {booking.customerFacebook}</div>
                  )}
                </div>

                <div className="space-y-1.5 border-t border-white/10 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                  <div className="flex justify-between">
                    <span className="text-[#C9D3E0]">Reservation Fee Paid:</span>
                    <span className="font-extrabold text-[#00FF78]">
                      {formatPhp(booking.reservationFeePhp)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#C9D3E0]">Est. Trip Total:</span>
                    <span className="font-bold text-white">
                      {formatPhp(booking.estimatedTotalPhp)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#C9D3E0]">Est. Balance on Pickup:</span>
                    <span className="font-extrabold text-[#FFB000]">
                      {formatPhp(booking.balanceOnPickupPhp)}
                    </span>
                  </div>
                  {booking.paymongoPaymentId && (
                    <div className="pt-1 font-mono text-[10px] text-white/45">
                      PayMongo ID: {booking.paymongoPaymentId}
                    </div>
                  )}
                </div>
              </div>

              {booking.notes && (
                <div className="mt-4 border-t border-white/10 pt-3 text-xs text-[#C9D3E0]">
                  <strong className="text-white">Notes / Luggage:</strong> {booking.notes}
                </div>
              )}
            </div>

            {/* Action Buttons: Copy for PM, SMS OTW, Print Voucher */}
            <div className="mt-7 flex flex-wrap items-center gap-3 print:hidden">
              <button
                type="button"
                onClick={copySummary}
                className="otw-btn-green inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-extrabold"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>
                  {copied ? "Copied! Paste in Messenger / SMS" : "Copy Details to PM OTW"}
                </span>
              </button>

              <a
                href={`sms:${OTW_CONTACT.phoneRaw}?body=${encodeURIComponent(summaryText)}`}
                className="otw-btn-cyan inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-extrabold"
              >
                <MessageSquare className="h-4 w-4" />
                <span>SMS Dispatch ({OTW_CONTACT.phoneDisplay})</span>
              </a>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#07090D] px-5 py-3 text-xs font-bold text-white transition hover:border-white/40"
              >
                <Printer className="h-4 w-4" />
                <span>Print Voucher</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BookingSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#07090D] text-white">
          <Loader2 className="h-8 w-8 animate-spin text-[#00FF78]" />
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
