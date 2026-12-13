import { Suspense } from "react";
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
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* apply the saved theme before first paint so there is no dark -> light flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <ToastProvider>
          <div className="flex h-screen flex-col overflow-hidden">
            <PromoBanner />
            <div className="flex min-h-0 flex-1">
              {/* usePathname() inside IconRail is only known at request time, so it streams in behind a placeholder of the same width */}
              <Suspense fallback={<div className="hidden w-[60px] shrink-0 border-r border-line bg-app md:block" />}>
                <IconRail />
              </Suspense>
              {children}
            </div>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
