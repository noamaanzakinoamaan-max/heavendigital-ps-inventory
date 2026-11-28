import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HeavenDigital — PS Account Inventory",
  description:
    "PlayStation account inventory, seller purchases, customer assignments, revenue and profit tracking for HeavenDigital.",
  applicationName: "HeavenDigital PS Inventory",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-bg font-sans text-zinc-100 antialiased">
        {children}
      </body>
    </html>
  );
}
