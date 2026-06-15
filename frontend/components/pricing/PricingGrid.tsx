'use client'
import { useState } from 'react'
import PricingCard from './PricingCard'
import { Currency } from '@/lib/constants'

export default function PricingGrid() {
  const [currency, setCurrency] = useState<Currency>('NGN')

  return (
    <div className="pricing-section">
      <div className="currency-toggle-wrapper">
        <div className="currency-toggle">
          <button 
            className={`toggle-btn ${currency === 'NGN' ? 'active' : ''}`}
            onClick={() => setCurrency('NGN')}
          >
            NGN
          </button>
          <button 
            className={`toggle-btn ${currency === 'USD' ? 'active' : ''}`}
            onClick={() => setCurrency('USD')}
          >
            USD
          </button>
          <div className={`toggle-slider ${currency === 'USD' ? 'right' : ''}`}></div>
        </div>
      </div>

      <div className="pricing-grid">
        <PricingCard tierId="starter" currency={currency} />
        <PricingCard tierId="semester" currency={currency} />
        <PricingCard tierId="value" currency={currency} />
        <PricingCard tierId="bulk" currency={currency} />
      </div>
    </div>
  )
}
