"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { BookingRecord } from "@/lib/bookings-store";
import { ArrowLeft, CreditCard, RotateCcw, XCircle } from "lucide-react";

function CancelledContent() {
  const searchParams = useSearchParams();
  const ref = searchParams.get("ref") || "";
  const [booking, setBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (!ref) return;
    fetch(`/api/bookings/${encodeURIComponent(ref)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.booking) setBooking(d.booking);
      })
      .catch(() => {});
  }, [ref]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#07090D] px-4 py-12 text-white">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/15 bg-[#121821] shadow-2xl">
        <div className="grid h-2 grid-cols-3">
          <div className="bg-[#00FF78]" />
          <div className="bg-[#00D5FF]" />
          <div className="bg-[#FFB000]" />
        </div>

        <div className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFB000]/15 text-[#FFB000]">
            <XCircle className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold">
            Reservation Payment Cancelled
          </h1>
          <p className="mt-2 text-sm text-[#C9D3E0]">
            No worries! Nothing was charged. Your trip details{" "}
            {ref && <span className="font-mono font-bold text-[#00D5FF]">({ref})</span>}{" "}
            are still saved if you want to finish your ₱100 PayMongo reservation.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            {booking?.paymongoCheckoutUrl && (
              <a
                href={booking.paymongoCheckoutUrl}
                className="otw-btn-green inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold"
              >
                <CreditCard className="h-4 w-4" />
                <span>Resume ₱100 Payment</span>
              </a>
            )}
            <Link
              href="/#book"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-[#07090D] px-6 py-3 text-sm font-bold text-white transition hover:border-white/40"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Edit Booking</span>
            </Link>
          </div>

          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-white/55 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to OTW Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function BookingCancelledPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07090D]" />}>
      <CancelledContent />
    </Suspense>
  );
}
