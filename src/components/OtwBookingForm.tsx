"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  calculateTripEstimate,
  formatPhp,
  OTW_SERVICES,
  QUICK_DESTINATIONS,
  QUICK_PICKUP_SPOTS,
  RESERVATION_FEE_PHP,
  type DriveMode,
  type ServiceId,
} from "@/lib/otw-config";
import {
  ArrowRight,
  CalendarClock,
  Car,
  CheckCircle2,
  CreditCard,
  Info,
  Loader2,
  MapPin,
  Navigation,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";

interface OtwBookingFormProps {
  selectedService: ServiceId;
  onSelectService: (id: ServiceId) => void;
  paymongoMode: "paymongo_live" | "paymongo_test" | "demo";
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function getDefaultSchedule() {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(7, 0, 0, 0);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return {
    pickup: toLocalDateTimeInput(start),
    ret: toLocalDateTimeInput(end),
  };
}

export default function OtwBookingForm({
  selectedService,
  onSelectService,
  paymongoMode,
}: OtwBookingFormProps) {
  const defaults = useMemo(() => getDefaultSchedule(), []);

  const [driveMode, setDriveMode] = useState<DriveMode>("with-driver");
  const [pickupLocation, setPickupLocation] = useState("");
  const [pickupMapLink, setPickupMapLink] = useState("");
  const [destination, setDestination] = useState("");
  const [roundTrip, setRoundTrip] = useState(true);
  const [pickupDateTime, setPickupDateTime] = useState(defaults.pickup);
  const [returnDateTime, setReturnDateTime] = useState(defaults.ret);
  const [passengers, setPassengers] = useState(8);
  const [notes, setNotes] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerFacebook, setCustomerFacebook] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Auto-sync driver preference when user clicks "kanya kanya" vs "with driver"
  useEffect(() => {
    const svc = OTW_SERVICES.find((s) => s.id === selectedService);
    if (svc) {
      setDriveMode(svc.defaultDriveMode);
    }
  }, [selectedService]);

  const activeService = useMemo(
    () => OTW_SERVICES.find((s) => s.id === selectedService) || OTW_SERVICES[0],
    [selectedService]
  );

  const estimate = useMemo(
    () =>
      calculateTripEstimate({
        serviceId: selectedService,
        driveMode,
        pickupDateTime,
        returnDateTime,
      }),
    [selectedService, driveMode, pickupDateTime, returnDateTime]
  );

  const applyDurationPreset = (hours: number) => {
    const start = new Date(pickupDateTime);
    if (Number.isNaN(start.getTime())) return;
    const end = new Date(start.getTime() + hours * 60 * 60 * 1000);
    setReturnDateTime(toLocalDateTimeInput(end));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/bookings/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService,
          driveMode,
          pickupLocation,
          pickupMapLink,
          destination,
          roundTrip,
          pickupDateTime,
          returnDateTime,
          passengers,
          notes,
          customerName,
          customerPhone,
          customerEmail,
          customerFacebook,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Something went wrong creating your reservation.");
        setSubmitting(false);
        return;
      }

      if (data.checkoutUrl) {
        const isLocalHttp =
          window.location.protocol === "http:" && data.mode !== "demo";
        if (isLocalHttp && data.bookingRef) {
          // On local HTTP dev, PayMongo cannot auto-redirect to non-HTTPS localhost,
          // so open PayMongo Checkout in a new tab and show the live verifying voucher here!
          window.open(data.checkoutUrl, "_blank", "noopener,noreferrer");
          window.location.href = `/booking/success?ref=${encodeURIComponent(
            data.bookingRef
          )}`;
        } else {
          window.location.href = data.checkoutUrl;
        }
      } else {
        setErrorMsg("Checkout link was not returned. Please try again.");
        setSubmitting(false);
      }
    } catch {
      setErrorMsg("Network error connecting to OTW checkout. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* LEFT 7 COLUMNS: STEP-BY-STEP BOOKING FORM */}
      <div className="space-y-6 lg:col-span-7">
        {/* STEP 1: SERVICE & DRIVER CHOICE */}
        <div className="rounded-3xl border border-white/10 bg-[#121821] p-6 sm:p-7">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00FF78] text-sm font-extrabold text-[#07090D]">
                1
              </span>
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  Anong lakad &amp; need ba ng driver?
                </h3>
                <p className="text-xs text-[#C9D3E0]">
                  Choose your trip type and whether you want to self-drive or relax with an OTW driver.
                </p>
              </div>
            </div>
          </div>

          {/* 4 Service Pills */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {OTW_SERVICES.map((svc) => {
              const active = svc.id === selectedService;
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => onSelectService(svc.id)}
                  style={{
                    backgroundColor: active ? svc.accent : "#1A212C",
                    color: active ? svc.textColor : "#FFFFFF",
                    boxShadow: active ? `0 6px 0 ${svc.shadow}` : "none",
                  }}
                  className={`rounded-2xl border p-3 text-left transition ${
                    active
                      ? "border-transparent -translate-y-0.5"
                      : "border-white/10 hover:border-white/30"
                  }`}
                >
                  <div className="font-otw-script text-xl leading-tight">{svc.title}</div>
                  <div
                    className={`mt-1 text-[11px] font-semibold ${
                      active ? "text-[#07090D]/80" : "text-[#C9D3E0]"
                    }`}
                  >
                    {svc.subtitle}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Explicit Driver Toggle */}
          <div className="mt-5">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#C9D3E0]">
              Driver Preference
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDriveMode("with-driver")}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  driveMode === "with-driver"
                    ? "border-[#00D5FF] bg-[#00D5FF]/15 text-white"
                    : "border-white/10 bg-[#0B0F16] text-white/75 hover:border-white/25"
                }`}
              >
                <div
                  className={`mt-0.5 rounded-xl p-2 ${
                    driveMode === "with-driver"
                      ? "bg-[#00D5FF] text-[#07090D]"
                      : "bg-white/10 text-white/70"
                  }`}
                >
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 font-extrabold">
                    <span>With OTW Driver</span>
                    {driveMode === "with-driver" && (
                      <CheckCircle2 className="h-4 w-4 text-[#00D5FF]" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#C9D3E0]">
                    Chill ka lang, experienced OTW driver na ang bahala sa daan at parking.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDriveMode("self-drive")}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  driveMode === "self-drive"
                    ? "border-[#00FF78] bg-[#00FF78]/15 text-white"
                    : "border-white/10 bg-[#0B0F16] text-white/75 hover:border-white/25"
                }`}
              >
                <div
                  className={`mt-0.5 rounded-xl p-2 ${
                    driveMode === "self-drive"
                      ? "bg-[#00FF78] text-[#07090D]"
                      : "bg-white/10 text-white/70"
                  }`}
                >
                  <Car className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 font-extrabold">
                    <span>Self-Drive (Kanya-Kanya)</span>
                    {driveMode === "self-drive" && (
                      <CheckCircle2 className="h-4 w-4 text-[#00FF78]" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#C9D3E0]">
                    Ikaw ang magmamaneho! Full control sa itinerary at stops niyo.
                  </p>
                </div>
              </button>
            </div>

            {driveMode === "self-drive" && (
              <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-[#00FF78]/25 bg-[#00FF78]/10 px-4 py-3 text-xs text-[#D6FFE8]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#00FF78]" />
                <span>
                  <strong>Self-Drive Reminder:</strong> Please prepare a valid PH Driver&apos;s
                  License + 1 valid Gov&apos;t ID upon Mitsubishi L300 turnover.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* STEP 2: PICKUP LOCATION & DESTINATION */}
        <div className="rounded-3xl border border-white/10 bg-[#121821] p-6 sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00D5FF] text-sm font-extrabold text-[#07090D]">
              2
            </span>
            <div>
              <h3 className="text-lg font-extrabold text-white">
                Saan ang pickup &amp; saan ang lakad?
              </h3>
              <p className="text-xs text-[#C9D3E0]">
                Enter your exact pickup address/landmark and destination so dispatch can prep your route.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="pickupLocation"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C9D3E0]"
              >
                <MapPin className="h-3.5 w-3.5 text-[#00FF78]" /> Pickup Location / Address *
              </label>
              <input
                id="pickupLocation"
                type="text"
                required
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                placeholder="e.g. NAIA Terminal 3 Arrival Bay 4, or House # / Condo / Landmark"
                className="w-full rounded-2xl border border-white/15 bg-[#07090D] px-4 py-3.5 text-sm font-medium text-white placeholder-white/35 outline-none transition focus:border-[#00FF78]"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_PICKUP_SPOTS.map((spot) => (
                  <button
                    key={spot}
                    type="button"
                    onClick={() => setPickupLocation(spot)}
                    className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#C9D3E0] transition hover:border-[#00FF78]/50 hover:text-white"
                  >
                    + {spot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="pickupMapLink"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#C9D3E0]"
              >
                Google Maps / Waze Pin Link{" "}
                <span className="font-normal lowercase text-white/45">(optional)</span>
              </label>
              <input
                id="pickupMapLink"
                type="text"
                value={pickupMapLink}
                onChange={(e) => setPickupMapLink(e.target.value)}
                placeholder="Paste Google Maps or Waze share link para exact sa gate!"
                className="w-full rounded-2xl border border-white/10 bg-[#07090D] px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00D5FF]"
              />
            </div>

            <div>
              <label
                htmlFor="destination"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C9D3E0]"
              >
                <Navigation className="h-3.5 w-3.5 text-[#FFB000]" /> Destination / Main Stop *
              </label>
              <input
                id="destination"
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Laiya Beach Batangas, Tagaytay, Baguio, Event Venue"
                className="w-full rounded-2xl border border-white/15 bg-[#07090D] px-4 py-3.5 text-sm font-medium text-white placeholder-white/35 outline-none transition focus:border-[#FFB000]"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_DESTINATIONS.map((dest) => (
                  <button
                    key={dest}
                    type="button"
                    onClick={() => setDestination(dest)}
                    className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#C9D3E0] transition hover:border-[#FFB000]/50 hover:text-white"
                  >
                    + {dest}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-white/10 bg-[#07090D]/70 px-4 py-3">
              <input
                type="checkbox"
                checked={roundTrip}
                onChange={(e) => setRoundTrip(e.target.checked)}
                className="h-4 w-4 accent-[#00FF78]"
              />
              <span className="text-sm font-semibold text-white/90">
                Round-trip / Balikan{" "}
                <span className="text-xs font-normal text-[#C9D3E0]">
                  (uncheck if one-way drop-off only)
                </span>
              </span>
            </label>
          </div>
        </div>

        {/* STEP 3: BORROW DATE, TIME & PASSENGERS */}
        <div className="rounded-3xl border border-white/10 bg-[#121821] p-6 sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFB000] text-sm font-extrabold text-[#07090D]">
              3
            </span>
            <div>
              <h3 className="text-lg font-extrabold text-white">
                Kailan hihiramin &amp; ilan ang tropa?
              </h3>
              <p className="text-xs text-[#C9D3E0]">
                Pick your borrow start time, return schedule, and headcount.
              </p>
            </div>
          </div>

          {/* Quick Duration Buttons */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#C9D3E0]">Quick duration:</span>
            {[
              { label: "Half-Day (12 hrs)", hrs: 12 },
              { label: "1 Day (24 hrs)", hrs: 24 },
              { label: "Weekend (2 Days)", hrs: 48 },
              { label: "3 Days", hrs: 72 },
            ].map((d) => (
              <button
                key={d.label}
                type="button"
                onClick={() => applyDurationPreset(d.hrs)}
                className="rounded-full border border-[#FFB000]/30 bg-[#FFB000]/10 px-3 py-1 text-xs font-bold text-[#FFB000] transition hover:bg-[#FFB000]/20"
              >
                {d.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pickupDateTime"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C9D3E0]"
              >
                <CalendarClock className="h-3.5 w-3.5 text-[#00FF78]" /> Pickup Date &amp; Time *
              </label>
              <input
                id="pickupDateTime"
                type="datetime-local"
                required
                value={pickupDateTime}
                onChange={(e) => setPickupDateTime(e.target.value)}
                className="w-full rounded-2xl border border-white/15 bg-[#07090D] px-4 py-3.5 text-sm font-semibold text-white outline-none transition focus:border-[#00FF78]"
              />
            </div>

            <div>
              <label
                htmlFor="returnDateTime"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C9D3E0]"
              >
                <CalendarClock className="h-3.5 w-3.5 text-[#00D5FF]" /> Return Date &amp; Time *
              </label>
              <input
                id="returnDateTime"
                type="datetime-local"
                required
                value={returnDateTime}
                onChange={(e) => setReturnDateTime(e.target.value)}
                className="w-full rounded-2xl border border-white/15 bg-[#07090D] px-4 py-3.5 text-sm font-semibold text-white outline-none transition focus:border-[#00D5FF]"
              />
            </div>
          </div>

          {/* Passengers Stepper */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#07090D] p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C9D3E0]">
                  <Users className="h-4 w-4 text-[#00D5FF]" /> Passengers (Max 17)
                </span>
                <span className="rounded-full bg-[#00D5FF]/15 px-2.5 py-0.5 text-xs font-extrabold text-[#00D5FF]">
                  {passengers} pax
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={17}
                value={passengers}
                onChange={(e) => setPassengers(Number(e.target.value))}
                className="mt-3 w-full accent-[#00D5FF]"
              />
              <div className="mt-1 flex justify-between text-[11px] text-white/45">
                <span>1 pax</span>
                <span>L300 Sweet Spot: 8–15 pax</span>
                <span>17 max</span>
              </div>
            </div>

            <div>
              <label
                htmlFor="notes"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#C9D3E0]"
              >
                Luggage / Special Requests{" "}
                <span className="font-normal lowercase text-white/45">(optional)</span>
              </label>
              <textarea
                id="notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. 3 balikbayan boxes, beach cooler, flight number PR103, multiple pickup stops..."
                className="w-full rounded-2xl border border-white/10 bg-[#07090D] px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#FFB000]"
              />
            </div>
          </div>
        </div>

        {/* STEP 4: CONTACT DETAILS */}
        <div className="rounded-3xl border border-white/10 bg-[#121821] p-6 sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-extrabold text-[#07090D]">
              4
            </span>
            <div>
              <h3 className="text-lg font-extrabold text-white">Your Contact Details</h3>
              <p className="text-xs text-[#C9D3E0]">
                For your PayMongo e-receipt, instant booking voucher, and OTW dispatch confirmation.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="customerName"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#C9D3E0]"
              >
                Full Name *
              </label>
              <input
                id="customerName"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Juan Dela Cruz"
                className="w-full rounded-2xl border border-white/15 bg-[#07090D] px-4 py-3.5 text-sm font-medium text-white placeholder-white/35 outline-none transition focus:border-[#00FF78]"
              />
            </div>

            <div>
              <label
                htmlFor="customerPhone"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#C9D3E0]"
              >
                Mobile Number (SMS / Viber) *
              </label>
              <input
                id="customerPhone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+63 917 123 4567"
                className="w-full rounded-2xl border border-white/15 bg-[#07090D] px-4 py-3.5 text-sm font-medium text-white placeholder-white/35 outline-none transition focus:border-[#00FF78]"
              />
            </div>

            <div>
              <label
                htmlFor="customerEmail"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#C9D3E0]"
              >
                Email Address (for PayMongo Receipt) *
              </label>
              <input
                id="customerEmail"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="juan@email.com"
                className="w-full rounded-2xl border border-white/15 bg-[#07090D] px-4 py-3.5 text-sm font-medium text-white placeholder-white/35 outline-none transition focus:border-[#00D5FF]"
              />
            </div>

            <div>
              <label
                htmlFor="customerFacebook"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#C9D3E0]"
              >
                Facebook / Messenger Name{" "}
                <span className="font-normal lowercase text-white/45">(optional)</span>
              </label>
              <input
                id="customerFacebook"
                type="text"
                value={customerFacebook}
                onChange={(e) => setCustomerFacebook(e.target.value)}
                placeholder="Para madali ka namin ma-PM!"
                className="w-full rounded-2xl border border-white/10 bg-[#07090D] px-4 py-3.5 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#FFB000]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT 5 COLUMNS: STICKY LIVE RIDE SUMMARY & PAYMONGO ₱100 CHECKOUT */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 overflow-hidden rounded-3xl border border-white/15 bg-[#121821] shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
          {/* OTW 3-Color Top Accent Strip */}
          <div className="grid h-2 grid-cols-3">
            <div className="bg-[#00FF78]" />
            <div className="bg-[#00D5FF]" />
            <div className="bg-[#FFB000]" />
          </div>

          <div className="p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#00FF78]">
                  Live Ride Summary
                </p>
                <h3 className="text-xl font-extrabold text-white">
                  White Mitsubishi L300
                </h3>
              </div>
              <img
                src="/brand/l300-hero-render.png"
                alt="OTW Mitsubishi L300"
                className="h-14 w-24 object-contain"
              />
            </div>

            {/* Selected Service & Driver Badges */}
            <div className="mt-4 flex flex-wrap gap-2">
              <span
                style={{
                  backgroundColor: activeService.accent,
                  color: activeService.textColor,
                }}
                className="rounded-full px-3 py-1 text-xs font-extrabold"
              >
                {activeService.title}
              </span>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold ${
                  driveMode === "with-driver"
                    ? "border-[#00D5FF]/40 bg-[#00D5FF]/15 text-[#00D5FF]"
                    : "border-[#00FF78]/40 bg-[#00FF78]/15 text-[#00FF78]"
                }`}
              >
                {driveMode === "with-driver" ? "With OTW Driver" : "Self-Drive"}
              </span>
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-white/85">
                {passengers} pax · {roundTrip ? "Round-Trip" : "One-Way"}
              </span>
            </div>

            {/* Route & Schedule Snapshot */}
            <div className="mt-5 space-y-2.5 rounded-2xl border border-white/10 bg-[#07090D] p-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="text-white/50">Pickup:</span>
                <span className="max-w-[68%] text-right font-semibold text-white">
                  {pickupLocation || "Enter pickup location"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-white/50">Destination:</span>
                <span className="max-w-[68%] text-right font-semibold text-white">
                  {destination || "Enter destination"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                <span className="text-white/50">Duration:</span>
                <span className="font-bold text-[#FFB000]">
                  ~{estimate.hours} hrs ({estimate.days}{" "}
                  {estimate.days === 1 ? "day" : "days"})
                </span>
              </div>
            </div>

            {/* Transparent Estimate Breakdown */}
            <div className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between text-[#C9D3E0]">
                <span>Est. L300 Vehicle Rate</span>
                <span className="font-semibold text-white">
                  {formatPhp(estimate.estimatedRentalPhp)}
                </span>
              </div>
              <div className="flex justify-between text-[#C9D3E0]">
                <span>
                  {driveMode === "with-driver"
                    ? "Est. OTW Driver Service"
                    : "Driver Fee (Self-Drive)"}
                </span>
                <span className="font-semibold text-white">
                  {driveMode === "with-driver"
                    ? formatPhp(estimate.driverFeePhp)
                    : "₱0"}
                </span>
              </div>
              <div className="flex justify-between text-xs text-white/55">
                <span>Est. Balance Payable on Pickup (less ₱100)</span>
                <span>{formatPhp(estimate.balanceOnPickupPhp)}</span>
              </div>
              <p className="pt-1 text-[11px] leading-relaxed text-white/45">
                *Final balance depends on exact distance/tolls &amp; is confirmed by OTW dispatch.
                Your ₱100 reservation fee is 100% deductible from your trip balance.
              </p>
            </div>

            {/* DUE TODAY BOX: ₱100 PAYMONGO RESERVATION FEE */}
            <div className="mt-5 rounded-2xl border border-[#00FF78]/40 bg-gradient-to-br from-[#00FF78]/15 via-[#00D5FF]/10 to-transparent p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#00FF78]">
                    Due Today to Lock Slot
                  </div>
                  <div className="text-xs text-[#C9D3E0]">
                    100% Deductible Reservation Fee
                  </div>
                </div>
                <div className="text-3xl font-extrabold text-white">
                  {formatPhp(RESERVATION_FEE_PHP)}
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="mt-4 rounded-2xl border border-red-500/40 bg-red-500/15 px-4 py-3 text-xs font-semibold text-red-200">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="otw-btn-green mt-5 flex w-full items-center justify-center gap-2.5 rounded-full px-6 py-4 text-base font-extrabold disabled:cursor-not-allowed disabled:opacity-65"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Opening PayMongo Checkout...</span>
                </>
              ) : (
                <>
                  <CreditCard className="h-5 w-5" />
                  <span>Pay ₱100 Reservation via PayMongo</span>
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>

            {/* PayMongo Trust Badges */}
            <div className="mt-4 flex flex-col items-center gap-2 text-center">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {["GCash", "Maya", "QRPh", "GrabPay", "Visa / MC"].map((m) => (
                  <span
                    key={m}
                    className="rounded-md border border-white/10 bg-[#07090D] px-2.5 py-1 text-[11px] font-bold text-[#C9D3E0]"
                  >
                    {m}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-white/55">
                <ShieldCheck className="h-3.5 w-3.5 text-[#00FF78]" />
                <span>
                  Secured by PayMongo Checkout{" "}
                  {paymongoMode === "paymongo_test" && "(Test Mode Active)"}
                  {paymongoMode === "demo" && "(Demo Preview)"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
