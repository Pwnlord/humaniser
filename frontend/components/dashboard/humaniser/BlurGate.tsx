'use client'
import Link from 'next/link'

interface BlurGateProps {
  totalWords: number
  visibleWords: number
}

export default function BlurGate({ totalWords, visibleWords }: BlurGateProps) {
  const lockedWords = Math.max(0, totalWords - visibleWords)
  
  if (lockedWords <= 0) return null

  return (
    <div className="blur-overlay">
      <div className="blur-card">
        <div className="blur-card-eyebrow">LIMIT REACHED</div>
        <h4>{lockedWords} words locked</h4>
        <p>First {visibleWords} words are free. Please purchase tokens to reveal the full humanised document.</p>
        <Link href="/pricing" target="_blank" className="buy-btn" style={{ textDecoration: 'none', display: 'inline-block' }}>
          BUY TOKENS →
        </Link>
        <div className="no-sub-badge">One-time payment. No sub.</div>
      </div>
    </div>
  )
}
