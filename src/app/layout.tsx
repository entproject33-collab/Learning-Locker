import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const title = "Learning Locker — Turn any file into a quiz";
const description =
  "Upload a PDF, Word doc, text file, or your notes and get an instant multiple-choice quiz with explanations, scoring, and review.";

export const metadata: Metadata = {
  title,
  description,
  applicationName: "Learning Locker",
  keywords: [
    "quiz generator",
    "AI quiz",
    "PDF to quiz",
    "study app",
    "active recall",
    "learning",
  ],
  openGraph: {
    title,
    description,
    type: "website",
    siteName: "Learning Locker",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#f5f0e6",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${instrumentSerif.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
