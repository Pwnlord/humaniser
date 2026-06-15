import SiteHeader from '@/components/landing/SiteHeader'
import HeroWidget from '@/components/landing/HeroWidget'
import ProofBar from '@/components/landing/ProofBar'
import Detectors from '@/components/landing/Detectors'
import Benefits from '@/components/landing/Benefits'
import HowItWorks from '@/components/landing/HowItWorks'
import Testimonials from '@/components/landing/Testimonials'
import Guarantee from '@/components/landing/Guarantee'
import FinalCta from '@/components/landing/FinalCta'
import ScrollReveal from '@/components/landing/ScrollReveal'

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="hero-badge">The #1 AI Humaniser for Students</div>
          <h1>Your AI Text,<br/><em>Rewritten to Pass Every Detector.</em></h1>
          <p className="hero-sub">Sleek AI rewrites your work to pass Turnitin, GPTZero, and Originality.ai &mdash; and still sound exactly like you.</p>
          <HeroWidget />
          <p className="hero-note">No account needed to try &middot; Results in seconds &middot; 500 words free</p>
        </section>

        <ScrollReveal>
          <ProofBar />
          <Detectors />
          <Benefits />
          <HowItWorks />
          <Testimonials />
          <Guarantee />
          <FinalCta />
        </ScrollReveal>
      </main>
      <footer>
        <div className="footer-logo">Sleek<span>AI</span></div>
        <div className="footer-copy">&copy; 2026 Sleek AI &middot; Privacy Policy &middot; Terms of Use</div>
      </footer>
    </>
  )
}
