import type { Metadata, Viewport } from "next";
import "./globals.css";

const title = "Youssef Muhammed Madboly · AI / LLM Engineer";
const description =
  "Interactive portfolio of Youssef Muhammed Madboly — AI & LLM Engineer (YOLOv8, OpenAI Real-time API, LangGraph, FastAPI). Hosted by Fahim, a chatbot with a director complex.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#06070a",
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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=Cairo:wght@400;700;900&family=Orbitron:wght@800&family=Bebas+Neue&family=Patrick+Hand&family=Bungee&family=Press+Start+2P&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
