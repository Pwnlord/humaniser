import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

import Header from "./components/Header";

export const metadata: Metadata = {
  title: "Sleek AI - Undetectable, Authentic Text",
  description: "Bypass AI detection with enterprise-grade humanization.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased bg-[#0f141b] text-white">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet"/>
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans bg-[#0f141b] text-[#dee2ed] selection:bg-[#00e5ff] selection:text-[#00626e]`}>
        <Header />
        <main className="w-full block">{children}</main>
        
        <footer className="w-full bg-[#0f141b] border-t border-[#30353d]/15 mt-24">
            <div className="flex flex-col md:flex-row justify-between items-center py-12 px-8 max-w-7xl mx-auto gap-6">
                <div className="flex flex-col items-center md:items-start gap-2">
                    <span className="text-lg font-bold text-[#dee2ed]">SleekAI</span>
                    <p className="text-[0.875rem] text-[#849396]">Made with ❤️ for humans who hate AI flags</p>
                </div>
                <div className="flex flex-wrap justify-center gap-8 font-serif text-[0.875rem]">
                    <a className="text-[#849396] hover:text-[#dee2ed] transition-colors" href="/pricing">Pricing</a>
                    <a className="text-[#849396] hover:text-[#dee2ed] transition-colors" href="/#faq">FAQ</a>
                    <a className="text-[#849396] hover:text-[#dee2ed] transition-colors" href="#">API Docs</a>
                    <a className="text-[#849396] hover:text-[#dee2ed] transition-colors" href="#">Blog</a>
                    <a className="text-[#849396] hover:text-[#dee2ed] transition-colors" href="#">Privacy</a>
                    <a className="text-[#849396] hover:text-[#dee2ed] transition-colors" href="#">Terms</a>
                </div>
                <div className="text-[#849396] text-sm">
                    © 2026 SleekAI. All rights reserved.
                </div>
            </div>
        </footer>
      </body>
    </html>
  );
}
