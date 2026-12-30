import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AlFurqan Admin",
  description: "AlFurqan backend and admin dashboard",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-[var(--bg)] text-slate-900">{children}</body>
    </html>
  );
}
