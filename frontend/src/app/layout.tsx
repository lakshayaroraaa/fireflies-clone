import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import PromoBanner from "@/components/PromoBanner";
import IconRail from "@/components/IconRail";
import { ToastProvider } from "@/components/Toast";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Fireflies Clone",
  description: "Meeting notes and transcription platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased">
        <ToastProvider>
          <div className="flex h-screen flex-col overflow-hidden">
            <PromoBanner />
            <div className="flex min-h-0 flex-1">
              <IconRail />
              {children}
            </div>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
