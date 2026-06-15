'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTokenStore } from '@/store/tokenStore'
import { useTokenBalance } from '@/hooks/useTokenBalance'

export default function PricingHeader() {
  const router = useRouter()
  const { balance } = useTokenStore()
  useTokenBalance()

  return (
    <header>
      <div className="header-left">
        <Link href="/" className="logo">Sleek<span>AI</span></Link>
        <div className="header-divider"></div>
        <button className="back-btn" onClick={() => router.push('/dashboard')}>
          <span className="back-arrow">←</span>
          <span>Back to Dashboard</span>
        </button>
      </div>
      <div className="header-right">
        <div className="balance-display">
          <div className="balance-icon">⬡</div>
          Current balance:&nbsp;<span className="balance-value">{balance !== null ? balance.toLocaleString() : '---'} tokens</span>
        </div>
      </div>
    </header>
  )
}
