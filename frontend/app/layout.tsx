import { Cormorant_Garamond, DM_Sans } from "next/font/google"
import AuthModal from "@/components/landing/AuthModal"
import "./globals.css"

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
})

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-dm-sans",
})

export const metadata = {
  title: "Sleek AI - Write Human. Always.",
  description: "Transform AI-generated text into natural, authentic writing that bypasses every major AI detector.",
  openGraph: {
    title: "Sleek AI - Write Human. Always.",
    description: "Bypass Turnitin, GPTZero, Originality.ai and 9 more detectors.",
    type: "website",
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${dmSans.variable}`}>
      <body>
        {children}
        <AuthModal />
      </body>
    </html>
  )
}
