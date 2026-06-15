import PricingHeader from '@/components/pricing/PricingHeader'
import PricingHero from '@/components/pricing/PricingHero'
import PricingGrid from '@/components/pricing/PricingGrid'
import GuaranteeStrip from '@/components/pricing/GuaranteeStrip'
import FAQSection from '@/components/pricing/FAQSection'

export default function PricingPage() {
  return (
    <>
      <PricingHeader />
      <div className="page">
        <PricingHero />
        <PricingGrid />
        <GuaranteeStrip />
        <FAQSection />
        <div className="pricing-footer">
           <div className="footer-logo">Sleek<span>AI</span></div>
           <div className="footer-copy">© 2026 Sleek AI. All rights reserved.</div>
        </div>
      </div>
    </>
  )
}
