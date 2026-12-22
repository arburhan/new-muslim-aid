import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Newmuslim Aid Foundation",
  description: "Complete guide and support for new Muslims in Bangladesh",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
