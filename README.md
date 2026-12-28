# OTW — Own The Way (`ano, tara?`)

Car & Mitsubishi L300 van rental web application with an interactive Three.js 3D vehicle hero and live **PayMongo ₱100 reservation checkout**.

## Features

- **Interactive 3D Mitsubishi L300 Hero:** Procedural Three.js model in official OTW livery (Go Green `#00FF78`, Sky Cyan `#00D5FF`, Drive Amber `#FFB000`, Night Road `#07090D`) running smoothly on a transparent, 4-edge feathered canvas in Take-Off mode.
- **4 OTW Services (`saan ang lakad?`):** `kanya kanya` (Self-Drive), `with driver`, `sundo't hatid` (Airport/Port transfer), and `ganap & gala` (Events & Outings).
- **₱100 PayMongo Checkout:** Supports GCash, Maya, QRPh, GrabPay, and Visa/Mastercard via PayMongo Checkout Sessions API v1, live return verification, printable booking vouchers, and HMAC-SHA256 webhook verification (`/api/paymongo/webhook`).
- **OTW Dispatch Dashboard (`/admin`):** Tracks incoming bookings, routes, borrow schedules, driver preferences, and payment statuses.

## Environment Variables

Copy `.env.example` to `.env.local` (or set in Vercel Project Settings):

```bash
PAYMONGO_SECRET_KEY=sk_test_...
NEXT_PUBLIC_PAYMONGO_PUBLIC_KEY=pk_test_...
PAYMONGO_WEBHOOK_SECRET=whsk_... # optional
NEXT_PUBLIC_OTW_PHONE=+639628258762
NEXT_PUBLIC_OTW_PHONE_DISPLAY=+63 962 825 8762
```

## Development

```bash
npm install
npm run dev
```
