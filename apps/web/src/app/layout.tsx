import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Transbest India | Ocean Freight",
  description:
    "A preview of the Transbest India freight forwarding website. Business details are demo content awaiting approval.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
