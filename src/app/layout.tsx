// The root layout file where we'll use the AuthProvider.

import type { Metadata } from "next";
import "./globals.css";
import AuthProvider from "./components/AuthProvider";
import localFont from "next/font/local";
import { Sora } from "next/font/google";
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

export const metadata = {
  title: "MindZed Infinity",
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
      <body className={`${clashDisplay.className} ${sora.variable} ${clashDisplay.variable}`}>
        <ScrollbarManager />
        <AuthProvider>
          <NavigationProgressBarProvider>
            <div className="min-h-screen">{children}</div>
          </NavigationProgressBarProvider>
        </AuthProvider>

        {/* ✅ Toast notifications */}
        <Toaster
          position="bottom-left"
          toastOptions={{
            style: {
              background: "#18181b",
              color: "#f4f4f5",
              borderRadius: "8px",
              fontSize: "0.9rem",
            },
            success: {
              iconTheme: { primary: "#22c55e", secondary: "#18181b" },
            },
            error: {
              iconTheme: { primary: "#ef4444", secondary: "#18181b" },
            },
          }}
        />
      </body>
    </html>
  );
}
