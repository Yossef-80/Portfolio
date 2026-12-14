import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "هو بيفتي.. ويوسف بيشتغل · Youssef",
  description:
    "An enthusiastic chatbot fakes Youssef's résumé — the Guardrail catches every lie. Portfolio of Youssef, AI Engineer.",
};

export const viewport: Viewport = {
  themeColor: "#060607",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
