// The root layout file where we'll use the AuthProvider.

import type { Metadata } from "next";
import "./globals.css";
import AuthProvider from "./components/AuthProvider";
import localFont from "next/font/local";
import { Sora, JetBrains_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { NavigationProgressBarProvider } from "./components/ui/NavigationProgressBar";
import ScrollbarManager from "./components/ui/ScrollbarManager";

const clashDisplay = localFont({
  src: "../fonts/ClashDisplay-Variable.ttf",
  variable: "--font-clash-display",
  weight: "200 300 400 500 600 700 800",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "MindZed Infinity ERP",
  description: "Enterprise Resource Planning System",
  icons: {
    icon: "/favicon.ico",
    apple: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" data-theme="dark">
      <head>
        <link
          rel="preload"
          href="/fonts/material-symbols-outlined.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body
        className={`${clashDisplay.variable} ${sora.variable} ${jetbrainsMono.variable} bg-[#060010] text-[#FFFFFF] font-body antialiased selection:bg-[#B33030] selection:text-white`}
      >
        <ScrollbarManager />
        <AuthProvider>
          <NavigationProgressBarProvider>
            <div className="min-h-screen bg-[#060010]">{children}</div>
          </NavigationProgressBarProvider>
        </AuthProvider>

        {/* ✅ Toast notifications */}
        <Toaster
          position="bottom-left"
          toastOptions={{
            style: {
              background: "#141220",
              color: "#FFFFFF",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: "8px",
              fontSize: "0.85rem",
            },
            success: {
              iconTheme: { primary: "#00D294", secondary: "#141220" },
            },
            error: {
              iconTheme: { primary: "#FB2C36", secondary: "#141220" },
            },
          }}
        />
      </body>
    </html>
  );
}
