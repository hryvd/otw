import type { Metadata } from "next";
import { Oleo_Script, Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

const oleoScript = Oleo_Script({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-oleo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "OTW — Own The Way | Ano, Tara? Car & Van Rental Philippines",
  description:
    "Rent a white Mitsubishi L300 van with OTW. Self-drive (kanya-kanya), with driver, sundo't hatid airport/port transfers, or ganap & gala group trips. Reserve your slot for only ₱100 via PayMongo.",
  icons: {
    icon: "/brand/otw-logo-dark-bg.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${poppins.variable} ${oleoScript.variable} scroll-smooth`}>
      <body className="bg-[#07090D] text-white antialiased selection:bg-[#00FF78] selection:text-[#07090D]">
        {children}
      </body>
    </html>
  );
}
