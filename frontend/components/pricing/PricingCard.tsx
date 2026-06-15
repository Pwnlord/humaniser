'use client'
import { useState } from 'react'
import { PRICING_TIERS, Currency } from '@/lib/constants'

interface PricingCardProps {
  tierId: keyof typeof PRICING_TIERS
  currency: Currency
}

export default function PricingCard({ tierId, currency }: PricingCardProps) {
  const [isLoading, setIsLoading] = useState(false)
  const tier = PRICING_TIERS[tierId]
  const price = tier.prices[currency]

  const handleBuyNow = async () => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: tierId, currency }),
      })
      const { url } = await res.json()
      if (url) window.location.href = url
    } catch (err) {
      console.error('Payment Error:', err)
      setIsLoading(false)
    }
  }

  const isStarter = tierId === 'starter'
  const isSemester = tierId === 'semester'
  const isValue = tierId === 'value'
  const isBulk = tierId === 'bulk'

  const savings = isSemester ? '33%' : isValue ? '52%' : isBulk ? '61%' : null
  
  // Format price
  const formattedPrice = currency === 'NGN' 
    ? `₦${price.toLocaleString()}` 
    : `$${price.toFixed(2)}`

  // Per token calculation (rough for display)
  const priceInCents = currency === 'USD' ? price * 100 : price / 50 // simplistic NGN cent equiv for display
  const perToken = currency === 'USD' 
    ? `$${(price / (tier.tokens / 1000)).toFixed(3)}`
    : `₦${(price / (tier.tokens / 1000)).toFixed(1)}`

  return (
    <div className={`pricing-card ${tier.popular ? 'popular' : ''}`}>
      {tier.popular && <div className="popular-badge">Most Popular</div>}
      <div className="card-tier">{tier.label}</div>
      <div className="card-tokens">{tier.tokens.toLocaleString()}</div>
      <div className="card-tokens-label">tokens</div>
      <div className="card-price-row">
        <div className="card-price">{formattedPrice}</div>
        {isStarter && (
          <div className="card-price-crossed">
            {currency === 'NGN' ? '₦7,500' : '$7.99'}
          </div>
        )}
      </div>
      <div className="card-per">{perToken} per 1,000 tokens</div>
      
      {savings && <div className="savings-badge">Save {savings}</div>}
      
      <div className="card-divider"></div>
      
      <div className="card-features">
        {isStarter && (
          <>
            <div className="card-feature"><span className="feature-check">✓</span><span>Enough for one full essay + revisions</span></div>
            <div className="card-feature"><span className="feature-check">✓</span><span>~2,800 tokens left after a 2,200-word doc</span></div>
          </>
        )}
        {isSemester && (
          <>
            <div className="card-feature"><span className="feature-check">✓</span><span>5–8 full documents covered</span></div>
            <div className="card-feature"><span className="feature-check">✓</span><span>Ideal for a full semester of assignments</span></div>
          </>
        )}
        {isValue && (
          <>
            <div className="card-feature"><span className="feature-check">✓</span><span>Heavy users & multiple essays</span></div>
            <div className="card-feature"><span className="feature-check">✓</span><span>Best value for regular use</span></div>
          </>
        )}
        {isBulk && (
          <>
            <div className="card-feature"><span className="feature-check">✓</span><span>Power users & agencies</span></div>
            <div className="card-feature"><span className="feature-check">✓</span><span>Maximum savings per token</span></div>
          </>
        )}
        
        <div className="card-feature"><span className="feature-check">✓</span><span>Instant delivery to your account</span></div>
        <div className="card-feature"><span className="feature-check">✓</span><span>Tokens never expire</span></div>
      </div>
      
      <button 
        className={`card-btn ${tier.popular ? 'card-btn-solid' : 'card-btn-outline'}`}
        onClick={handleBuyNow}
        disabled={isLoading}
      >
        {isLoading ? 'Redirecting...' : 'Buy Now →'}
      </button>
    </div>
  )
}
