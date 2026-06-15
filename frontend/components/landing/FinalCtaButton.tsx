"use client"

import { dispatchFocusTextBox } from '@/lib/events'

export default function FinalCtaButton() {
  return (
    <button 
      onClick={dispatchFocusTextBox} 
      className="cta-big reveal"
    >
      Start Free — No Card Needed
    </button>
  )
}
