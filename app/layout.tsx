import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FluentCMS Next.js starter",
  description: "Next.js frontend starter for FluentCMS",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
