'use client'
import { useTokenStore } from '@/store/tokenStore'
import { useTokenBalance } from '@/hooks/useTokenBalance'

export default function TokenPill() {
  const { balance } = useTokenStore()
  useTokenBalance() // initializes the balance

  return (
    <div className="token-pill">
      <div className="token-icon">✦</div>
      <span>{balance !== null ? balance.toLocaleString() : '---'} Tokens</span>
    </div>
  )
}
