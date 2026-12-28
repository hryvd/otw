"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { BookingRecord } from "@/lib/bookings-store";
import { formatPhp, OTW_SERVICES } from "@/lib/otw-config";
import {
  ArrowLeft,
  CalendarClock,
  Car,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";

function fmtDate(val: string) {
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function DispatchAdminPage() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [mode, setMode] = useState<string>("loading");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      const data = await res.json();
      setBookings(data.bookings || []);
      setMode(data.mode || "demo");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const paidBookings = bookings.filter((b) => b.status === "paid");
  const withDriverCount = bookings.filter((b) => b.driveMode === "with-driver").length;
  const collectedFees = paidBookings.reduce((sum, b) => sum + b.reservationFeePhp, 0);

  return (
    <div className="min-h-screen bg-[#07090D] text-white">
      <header className="border-b border-white/10 bg-[#0B0F16]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-bold text-[#C9D3E0] hover:border-white/40 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Website
            </Link>
            <img
              src="/brand/otw-logo-dark-bg.svg"
              alt="OTW"
              className="h-8 w-auto"
            />
            <div>
              <h1 className="text-base font-extrabold">OTW Dispatch Dashboard</h1>
              <p className="text-xs text-[#C9D3E0]">
                Live Mitsubishi L300 reservations &amp; PayMongo ₱100 status
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                mode === "paymongo_live"
                  ? "bg-[#00FF78]/15 text-[#00FF78]"
                  : mode === "paymongo_test"
                  ? "bg-[#00D5FF]/15 text-[#00D5FF]"
                  : "bg-[#FFB000]/15 text-[#FFB000]"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {mode === "paymongo_live"
                ? "PayMongo LIVE"
                : mode === "paymongo_test"
                ? "PayMongo TEST Connected"
                : "Demo Mode"}
            </span>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#121821] px-4 py-1.5 text-xs font-bold hover:border-white/40"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#121821] p-5">
            <div className="text-xs font-bold uppercase text-white/50">Total Bookings</div>
            <div className="mt-1 text-3xl font-extrabold text-white">{bookings.length}</div>
          </div>
          <div className="rounded-2xl border border-[#00FF78]/30 bg-[#121821] p-5">
            <div className="text-xs font-bold uppercase text-[#00FF78]">Paid Slots</div>
            <div className="mt-1 text-3xl font-extrabold text-[#00FF78]">
              {paidBookings.length}
            </div>
          </div>
          <div className="rounded-2xl border border-[#00D5FF]/30 bg-[#121821] p-5">
            <div className="text-xs font-bold uppercase text-[#00D5FF]">
              ₱100 Fees Collected
            </div>
            <div className="mt-1 text-3xl font-extrabold text-white">
              {formatPhp(collectedFees)}
            </div>
          </div>
          <div className="rounded-2xl border border-[#FFB000]/30 bg-[#121821] p-5">
            <div className="text-xs font-bold uppercase text-[#FFB000]">
              With Driver / Self
            </div>
            <div className="mt-1 text-2xl font-extrabold text-white">
              {withDriverCount} / {bookings.length - withDriverCount}
            </div>
          </div>
        </div>

        {/* Bookings Feed */}
        <div className="mt-8">
          <h2 className="mb-4 text-lg font-extrabold">Incoming Reservations</h2>
          {bookings.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 bg-[#121821]/60 p-12 text-center">
              <p className="text-base font-bold text-white">No bookings yet!</p>
              <p className="mt-1 text-sm text-[#C9D3E0]">
                Try creating a ₱100 test reservation on the home page to see it appear live here.
              </p>
              <Link
                href="/#book"
                className="otw-btn-green mt-5 inline-flex rounded-full px-6 py-2.5 text-xs font-extrabold"
              >
                Go to Booking Form
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((b) => {
                const svc = OTW_SERVICES.find((s) => s.id === b.serviceId);
                return (
                  <div
                    key={b.ref}
                    className="rounded-2xl border border-white/10 bg-[#121821] p-5 transition hover:border-white/25"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-extrabold text-[#00D5FF]">
                          {b.ref}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                            b.status === "paid"
                              ? "bg-[#00FF78]/15 text-[#00FF78]"
                              : "bg-[#FFB000]/15 text-[#FFB000]"
                          }`}
                        >
                          {b.status === "paid" ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> PAID ₱100
                            </>
                          ) : (
                            <>
                              <Clock className="h-3.5 w-3.5" /> PENDING PAYMENT
                            </>
                          )}
                        </span>
                        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold">
                          {svc?.title || b.serviceId}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            b.driveMode === "with-driver"
                              ? "bg-[#00D5FF]/15 text-[#00D5FF]"
                              : "bg-[#00FF78]/15 text-[#00FF78]"
                          }`}
                        >
                          {b.driveMode === "with-driver" ? (
                            <>
                              <UserCheck className="h-3 w-3" /> With Driver
                            </>
                          ) : (
                            <>
                              <Car className="h-3 w-3" /> Self-Drive
                            </>
                          )}
                        </span>
                      </div>

                      <Link
                        href={`/booking/success?ref=${encodeURIComponent(b.ref)}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#00D5FF] hover:underline"
                      >
                        Open Voucher <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 text-xs md:grid-cols-3">
                      <div>
                        <div className="font-bold text-white">{b.customerName}</div>
                        <div className="text-[#C9D3E0]">{b.customerPhone}</div>
                        <div className="text-white/55">{b.customerEmail}</div>
                        {b.customerFacebook && (
                          <div className="text-[#00D5FF]">FB: {b.customerFacebook}</div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-start gap-1.5 text-[#C9D3E0]">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00FF78]" />
                          <span>
                            <strong className="text-white">From:</strong> {b.pickupLocation}
                          </span>
                        </div>
                        <div className="flex items-start gap-1.5 text-[#C9D3E0]">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFB000]" />
                          <span>
                            <strong className="text-white">To:</strong> {b.destination} (
                            {b.roundTrip ? "Round-trip" : "One-way"})
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[#C9D3E0]">
                          <CalendarClock className="h-3.5 w-3.5 text-[#00D5FF]" />
                          <span>
                            {fmtDate(b.pickupDateTime)} → {fmtDate(b.returnDateTime)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[#C9D3E0]">
                          <Users className="h-3.5 w-3.5 text-white/60" />
                          <span>
                            {b.passengers} pax · Est. Balance:{" "}
                            <strong className="text-[#FFB000]">
                              {formatPhp(b.balanceOnPickupPhp)}
                            </strong>
                          </span>
                        </div>
                        {b.notes && (
                          <div className="text-white/60">Notes: {b.notes}</div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
