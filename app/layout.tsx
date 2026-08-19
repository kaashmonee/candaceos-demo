import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CandaceOS — Copilot for your private compute fleet",
  description:
    "An interactive hosted demo of CandaceOS: describe an outcome, review Copilot's plan, approve consequential actions, and watch your private fleet reconcile it.",
  openGraph: {
    title: "CandaceOS",
    description: "Copilot, across your whole private compute fleet.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "CandaceOS",
    description: "Copilot, across your whole private compute fleet.",
  },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#143c32",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
