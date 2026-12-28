"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { BookingRecord } from "@/lib/bookings-store";
import { CheckCircle2, CreditCard, Loader2, ShieldCheck } from "lucide-react";

function DemoCheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const ref = searchParams.get("ref") || "";
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [method, setMethod] = useState("GCash");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!ref) return;
    fetch(`/api/bookings/${encodeURIComponent(ref)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.booking) setBooking(d.booking);
      })
      .catch(() => {});
  }, [ref]);

  const handlePayDemo = async () => {
    if (!ref) return;
    setProcessing(true);
    await fetch(`/api/bookings/${encodeURIComponent(ref)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "complete_demo_payment" }),
    });
    router.push(`/booking/success?ref=${encodeURIComponent(ref)}`);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#07090D] px-4 py-12 text-white">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#121821] p-7 shadow-2xl">
        <div className="rounded-xl border border-[#FFB000]/35 bg-[#FFB000]/10 px-3.5 py-2 text-xs font-semibold text-[#FFD57A]">
          Demo Checkout Fallback — Add <code>PAYMONGO_SECRET_KEY</code> to <code>.env.local</code> for live PayMongo Checkout.
        </div>

        <div className="mt-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#00FF78]">
              PayMongo Checkout Preview
            </div>
            <h1 className="mt-1 text-xl font-extrabold">OTW Ride Reservation</h1>
          </div>
          <div className="text-2xl font-extrabold text-[#00FF78]">₱100.00</div>
        </div>

        {booking && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-[#07090D] p-4 text-xs text-[#C9D3E0]">
            <div>
              Ref: <strong className="font-mono text-white">{booking.ref}</strong>
            </div>
            <div className="mt-1">
              {booking.pickupLocation} → {booking.destination}
            </div>
          </div>
        )}

        <div className="mt-5 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-white/60">
            Select Payment Method
          </div>
          {["GCash", "Maya", "QRPh", "GrabPay", "Credit / Debit Card"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-sm font-bold transition ${
                method === m
                  ? "border-[#00FF78] bg-[#00FF78]/15 text-white"
                  : "border-white/10 bg-[#07090D] text-[#C9D3E0]"
              }`}
            >
              <span>{m}</span>
              {method === m && <CheckCircle2 className="h-4 w-4 text-[#00FF78]" />}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handlePayDemo}
          disabled={processing}
          className="otw-btn-green mt-6 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-extrabold"
        >
          {processing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CreditCard className="h-4 w-4" />
          )}
          <span>Simulate ₱100.00 Payment ({method})</span>
        </button>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-white/50">
          <ShieldCheck className="h-3.5 w-3.5 text-[#00FF78]" />
          <span>OTW Sandbox Fallback</span>
        </div>
      </div>
    </div>
  );
}

export default function DemoCheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07090D]" />}>
      <DemoCheckoutContent />
    </Suspense>
  );
}
