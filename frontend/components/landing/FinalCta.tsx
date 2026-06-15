import FinalCtaButton from './FinalCtaButton'

export default function FinalCta() {
  return (
    <section className="final-cta">
      <p className="section-label reveal">Get Started Today</p>
      <h2 className="reveal">Write Smart.<br /><em>Stay Invisible.</em></h2>
      <p className="reveal">Join 40,000+ students already submitting with confidence.</p>
      <FinalCtaButton />
      <div className="trust-row reveal">
        <span className="trust-item">98% bypass rate</span>
        <span className="trust-item">Free plan available</span>
        <span className="trust-item">Results in 5 seconds</span>
        <span className="trust-item">100% private</span>
      </div>
    </section>
  )
}
