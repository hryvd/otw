"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  formatPhp,
  OTW_CONTACT,
  OTW_SERVICES,
  RESERVATION_FEE_PHP,
  VEHICLE_SPECS,
  type ServiceId,
} from "@/lib/otw-config";
import OtwBookingForm from "./OtwBookingForm";
import {
  ArrowDownRight,
  CalendarCheck,
  CheckCircle2,
  Menu,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

const OtwVan3DStage = dynamic(() => import("./OtwVan3DStage"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[540px] w-full flex-col items-center justify-center gap-3 lg:h-[660px]">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#00FF78]/25 border-t-[#00FF78]" />
      <p className="text-sm font-semibold text-[#C9D3E0]">
        Loading OTW 3D Mitsubishi L300...
      </p>
    </div>
  ),
});

interface OtwHomePageProps {
  paymongoMode: "paymongo_live" | "paymongo_test" | "demo";
}

export default function OtwHomePage({ paymongoMode }: OtwHomePageProps) {
  const [selectedService, setSelectedService] = useState<ServiceId>("with-driver");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToBook = (serviceId?: ServiceId) => {
    if (serviceId) {
      setSelectedService(serviceId);
    }
    const el = document.getElementById("book");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#07090D] text-white">
      {/* STICKY TOP NAVIGATION */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07090D]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-3">
            <img
              src="/brand/otw-logo-dark-bg.svg"
              alt="otw logo"
              className="h-9 w-auto sm:h-10"
            />
            <div className="hidden sm:block">
              <div className="font-otw-script text-lg leading-none text-white">
                own the way
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#00FF78]">
                Car &amp; Van Rental PH
              </div>
            </div>
          </a>

          <nav className="hidden items-center gap-4 text-sm font-semibold text-[#C9D3E0] md:flex">
            <a href="#ride-3d" className="transition hover:text-white">
              Ride
            </a>
            <span aria-hidden="true" className="text-white/20 select-none">
              |
            </span>
            <a href="#services" className="transition hover:text-white">
              Services
            </a>
            <span aria-hidden="true" className="text-white/20 select-none">
              |
            </span>
            <a href="#specs" className="transition hover:text-white">
              Vehicle
            </a>
            <span aria-hidden="true" className="text-white/20 select-none">
              |
            </span>
            <a href="#how-it-works" className="transition hover:text-white">
              How It Works
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <a
              href={`tel:${OTW_CONTACT.phoneRaw}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C9D3E0] transition hover:text-[#00D5FF]"
            >
              <Phone className="h-3.5 w-3.5 text-[#00D5FF]" />
              <span>{OTW_CONTACT.phoneDisplay}</span>
            </a>
            <button
              type="button"
              onClick={() => scrollToBook()}
              className="otw-btn-green rounded-full px-5 py-2 text-xs font-extrabold"
            >
              Reserve — {formatPhp(RESERVATION_FEE_PHP)}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-xl border border-white/15 p-2 text-white md:hidden"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#0C1017] px-5 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm font-bold">
              <a href="#ride-3d" onClick={() => setMobileMenuOpen(false)}>
                Ride
              </a>
              <a href="#services" onClick={() => setMobileMenuOpen(false)}>
                Services
              </a>
              <a href="#specs" onClick={() => setMobileMenuOpen(false)}>
                Vehicle
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
                How It Works
              </a>
              <a
                href={`tel:${OTW_CONTACT.phoneRaw}`}
                className="flex items-center gap-2 text-[#00D5FF]"
              >
                <Phone className="h-4 w-4" />
                {OTW_CONTACT.phoneDisplay}
              </a>
              <button
                type="button"
                onClick={() => scrollToBook()}
                className="otw-btn-green mt-2 w-full rounded-full py-3 text-center text-sm font-extrabold"
              >
                Book Now — ₱100 Reservation
              </button>
            </div>
          </div>
        )}
      </header>

      {/* HERO SECTION + FRAMELESS, LARGER, EDGE-FADED 3D MITSUBISHI L300 */}
      <section
        id="top"
        className="relative overflow-hidden pb-12 pt-8 sm:pb-16 sm:pt-12"
      >
        {/* Ambient Brand Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-36 top-0 h-96 w-96 rounded-full bg-[#00FF78]/12 blur-[130px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-20 h-[28rem] w-[28rem] rounded-full bg-[#00D5FF]/12 blur-[140px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 left-1/3 h-80 w-80 rounded-full bg-[#FFB000]/10 blur-[140px]"
        />

        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
            {/* Hero Brand Copy */}
            <div className="relative z-20 lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#00FF78]/35 bg-[#00FF78]/10 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#00FF78]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Book Mo Na Ang Tropa!</span>
              </div>

              <div className="mt-5 flex items-center gap-4">
                <img
                  src="/brand/otw-logo-3d.png"
                  alt="OTW 3D Logo"
                  className="h-20 w-auto drop-shadow-[0_10px_28px_rgba(0,213,255,0.28)] sm:h-24"
                />
              </div>

              <h1 className="font-otw-script mt-3 -rotate-2 text-6xl leading-[1.02] text-[#FFB000] sm:text-7xl">
                ano, tara?
              </h1>

              <p className="mt-4 text-lg font-medium leading-relaxed text-[#C9D3E0] sm:text-xl">
                May lakad ka?{" "}
                <span className="font-extrabold text-[#00D5FF]">
                  May sasakyan kami.
                </span>{" "}
                Ikaw ang mag-drive, o kami na ang bahala.
              </p>

              {/* Signature 3-Stripe Speed Accent */}
              <div className="mt-5 flex flex-col gap-1.5">
                <div className="h-2 w-44 rounded-full bg-[#00FF78]" />
                <div className="ml-6 h-2 w-36 rounded-full bg-[#00D5FF]" />
                <div className="ml-12 h-2 w-28 rounded-full bg-[#FFB000]" />
              </div>

              {/* Hero CTAs */}
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => scrollToBook()}
                  className="otw-btn-green inline-flex items-center gap-2 rounded-full px-7 py-4 text-base font-extrabold"
                >
                  <span>Reserve Your Ride · ₱100</span>
                  <ArrowDownRight className="h-5 w-5" />
                </button>
                <a
                  href={`tel:${OTW_CONTACT.phoneRaw}`}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#121821] px-5 py-3.5 text-sm font-bold text-white transition hover:border-[#00D5FF] hover:text-[#00D5FF]"
                >
                  <Phone className="h-4 w-4 text-[#00D5FF]" />
                  <span>{OTW_CONTACT.phoneDisplay}</span>
                </a>
              </div>

              {/* Quick Trust Strip */}
              <div className="mt-7 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 text-xs">
                <div>
                  <div className="font-extrabold text-[#00FF78]">₱100 Only</div>
                  <div className="text-[#C9D3E0]">PayMongo Lock-In</div>
                </div>
                <div>
                  <div className="font-extrabold text-[#00D5FF]">15–17 Pax</div>
                  <div className="text-[#C9D3E0]">Cold Dual-AC L300</div>
                </div>
                <div>
                  <div className="font-extrabold text-[#FFB000]">24/7 Dispatch</div>
                  <div className="text-[#C9D3E0]">Self-Drive or Driver</div>
                </div>
              </div>
            </div>

            {/* Hero Frameless, Smoothly Feathered 3D Mitsubishi L300 */}
            <div
              id="ride-3d"
              className="relative z-10 -mx-4 sm:-mx-6 lg:col-span-7 lg:-ml-10 lg:mr-0"
            >
              <OtwVan3DStage />
            </div>
          </div>
        </div>
      </section>

      {/* ANIMATED NIGHT ROAD LANE DIVIDER */}
      <div className="bg-[#121821] py-5">
        <div className="otw-road-dashes otw-road-dashes-animated w-full" />
      </div>

      {/* SERVICES SECTION — FAITHFUL TO BRAND KIT "SAAN ANG LAKAD?" */}
      <section id="services" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="font-otw-script text-5xl text-white sm:text-6xl">
                saan ang lakad?
              </h2>
              <p className="mt-2 text-base font-medium text-[#C9D3E0] sm:text-lg">
                Kahit saan, may ride para sa&apos;yo. Tap a service to pre-fill your booking!
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#121821] px-4 py-2 text-xs font-bold text-[#C9D3E0]">
              <ShieldCheck className="h-4 w-4 text-[#00FF78]" />
              <span>All options lockable today for ₱100 via PayMongo</span>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {OTW_SERVICES.map((svc) => {
              const isSelected = selectedService === svc.id;
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => scrollToBook(svc.id)}
                  style={{
                    backgroundColor: svc.accent,
                    color: svc.textColor,
                    boxShadow: `0 11px 0 ${svc.shadow}`,
                  }}
                  className={`group relative flex flex-col justify-between rounded-[28px] p-7 text-left transition duration-150 hover:-translate-y-1 active:translate-y-1 ${
                    isSelected ? "ring-4 ring-white/50" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-otw-script text-4xl leading-none sm:text-[44px]">
                        {svc.title}
                      </span>
                      <span className="rounded-full bg-[#07090D]/15 px-3 py-1 text-xs font-extrabold">
                        Est. {formatPhp(svc.startingEstimate)} {svc.estimateUnit}
                      </span>
                    </div>
                    <p className="mt-3 text-base font-extrabold leading-snug sm:text-lg">
                      {svc.tagline}
                    </p>
                    <p className="mt-2 text-sm font-medium opacity-80">
                      {svc.description}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#07090D]/15 pt-4">
                    <div className="flex flex-wrap gap-1.5">
                      {svc.highlights.map((h) => (
                        <span
                          key={h}
                          className="rounded-full bg-[#07090D]/12 px-2.5 py-1 text-[11px] font-bold"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#07090D] px-4 py-1.5 text-xs font-extrabold text-white transition group-hover:scale-105">
                      Book This →
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* VEHICLE SPECS & SIGNATURE L300 SHOWCASE */}
      <section id="specs" className="relative overflow-hidden border-y border-white/10 bg-[#07090D] py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/4 top-1/2 h-72 w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#00D5FF]/10 blur-[120px]"
        />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left: Frameless Floating Mitsubishi L300 Side Profile */}
            <div className="relative lg:col-span-6">
              <div className="relative flex flex-col items-center">
                <span className="self-start rounded-full border border-[#FFB000]/30 bg-[#FFB000]/10 px-3.5 py-1 text-xs font-extrabold tracking-wider text-[#FFB000]">
                  OTW SIGNATURE UNIT
                </span>
                <img
                  src="/brand/l300-side-decal.png"
                  alt="OTW White Mitsubishi L300 Van Side View"
                  className="mt-4 w-full scale-105 object-contain drop-shadow-[0_28px_45px_rgba(0,213,255,0.16)]"
                />
                {/* Soft subtle neon road reflection line under the tires */}
                <div
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-4/5 rounded-full bg-gradient-to-r from-transparent via-[#00D5FF]/45 to-transparent blur-sm"
                />
              </div>
            </div>

            {/* Right: Practical Filipino Renter Vehicle Specs */}
            <div className="lg:col-span-6">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#00D5FF]">
                Built for Philippine Roads
              </span>
              <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
                Spacious, Malamig ang Aircon,{" "}
                <span className="text-[#00FF78]">Ready to Roll.</span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#C9D3E0] sm:text-base">
                Whether it&apos;s a Tagaytay weekend with the barkada, NAIA airport pickup with
                balikbayan boxes, or a company outing — our white Mitsubishi L300 is inspected,
                sanitized, and waiting for you to take off.
              </p>

              <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                {VEHICLE_SPECS.map((spec) => (
                  <div
                    key={spec.label}
                    className="rounded-2xl border border-white/10 bg-[#121821] p-4"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                      {spec.label}
                    </div>
                    <div className="mt-1 text-base font-extrabold text-white">
                      {spec.value}
                    </div>
                    <div className="mt-0.5 text-xs text-[#C9D3E0]">{spec.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — 3 SIMPLE STEPS */}
      <section id="how-it-works" className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#FFB000]">
              Mabilis &amp; Hassle-Free
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
              Lock Your Ride in 3 Steps —{" "}
              <span className="text-[#00FF78]">₱100 Lang!</span>
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                num: "01",
                color: "#00FF78",
                title: "Fill Up Your Lakad",
                desc: "Enter pickup location, destination, borrow date & time, headcount, and pick Self-Drive or With Driver.",
              },
              {
                num: "02",
                color: "#00D5FF",
                title: "Pay ₱100 via PayMongo",
                desc: "Pay securely using GCash, Maya, QRPh, GrabPay, or Card. Your ₱100 reservation fee is deducted from your final trip rate.",
              },
              {
                num: "03",
                color: "#FFB000",
                title: "OTW Is On The Way!",
                desc: "Get an instant Booking Voucher & Ref Code. Our dispatch confirms your schedule and brings the L300 right on time.",
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-3xl border border-white/10 bg-[#121821] p-6"
              >
                <div
                  style={{ color: step.color }}
                  className="text-3xl font-extrabold tracking-tight"
                >
                  {step.num}
                </div>
                <h3 className="mt-2 text-lg font-extrabold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#C9D3E0]">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MAIN RESERVATION & PAYMONGO CHECKOUT SECTION */}
      <section
        id="book"
        className="relative border-t border-white/10 bg-gradient-to-b from-[#0B1018] to-[#07090D] py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#00FF78]/35 bg-[#00FF78]/10 px-3.5 py-1 text-xs font-extrabold text-[#00FF78]">
                <CalendarCheck className="h-3.5 w-3.5" />
                <span>Instant Slot Lock · PayMongo Checkout</span>
              </div>
              <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-5xl">
                Reserve Your <span className="font-otw-script text-[#FFB000]">otw</span> Ride
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#C9D3E0] sm:text-base">
                Fill up your pickup location, borrow time, and driver option below. Only{" "}
                <strong className="text-white">₱100.00</strong> reservation fee today to secure
                the Mitsubishi L300!
              </p>
            </div>
          </div>

          <OtwBookingForm
            selectedService={selectedService}
            onSelectService={setSelectedService}
            paymongoMode={paymongoMode}
          />
        </div>
      </section>

      {/* BRAND KIT STORY CHAT BANNER ("Beach tayo this weekend!") */}
      <section className="border-t border-white/10 bg-[#0B0F16] py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-4">
            <div className="max-w-md rounded-[28px] rounded-bl-md bg-white px-6 py-4 text-base font-bold text-[#07090D] shadow-[0_8px_0_#8A93A3] sm:text-lg">
              Beach tayo this weekend! 🏖️
            </div>
            <div className="ml-auto max-w-md rounded-[28px] rounded-br-md bg-[#00D5FF] px-6 py-4 text-base font-bold text-[#07090D] shadow-[0_8px_0_#007A93] sm:text-lg">
              G! Pero paano tayo pupunta?
            </div>
            <div className="max-w-lg rounded-[28px] rounded-bl-md bg-white px-6 py-4 text-base font-bold text-[#07090D] shadow-[0_8px_0_#8A93A3] sm:text-lg">
              May <span className="font-extrabold text-[#00994A]">otw</span> naman. Sila na
              bahala sa sasakyan.
            </div>
          </div>

          <div className="mt-10 text-center">
            <div className="font-otw-script -rotate-2 text-6xl text-[#FFB000] sm:text-7xl">
              ano, tara?
            </div>
            <p className="mt-2 text-sm font-semibold text-[#C9D3E0]">
              Self-drive o may driver, ikaw ang pipili.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => scrollToBook()}
                className="otw-btn-green rounded-full px-8 py-3.5 text-sm font-extrabold"
              >
                Reserve Now — ₱100
              </button>
              <a
                href={`tel:${OTW_CONTACT.phoneRaw}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#121821] px-6 py-3.5 text-sm font-bold text-white transition hover:border-[#00FF78]"
              >
                <CheckCircle2 className="h-4 w-4 text-[#00FF78]" />
                <span>PM / Call {OTW_CONTACT.phoneDisplay}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 bg-[#07090D] pt-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 pb-10 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <img
              src="/brand/otw-logo-3d.png"
              alt="OTW 3D Logo"
              className="h-12 w-auto"
            />
            <div>
              <div className="font-otw-script text-xl text-white">own the way</div>
              <div className="text-xs text-[#C9D3E0]">
                Car rental · Driver services · PM is the key
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-bold text-[#C9D3E0]">
            <a
              href={`tel:${OTW_CONTACT.phoneRaw}`}
              className="text-white hover:text-[#00FF78]"
            >
              {OTW_CONTACT.phoneDisplay}
            </a>
            <a href="#book" className="hover:text-[#00D5FF]">
              Reserve a Ride
            </a>
            <Link href="/admin" className="hover:text-[#FFB000]">
              Dispatch Admin
            </Link>
          </div>
        </div>

        {/* Signature OTW Brand Kit 3-Color Footer Bar */}
        <div className="grid h-3 grid-cols-3">
          <div className="bg-[#00FF78]" />
          <div className="bg-[#00D5FF]" />
          <div className="bg-[#FFB000]" />
        </div>
      </footer>
    </div>
  );
}
