'use client'
import SleekBadge from '../shared/SleekBadge'
import { useHumaniserStore } from '@/store/humaniserStore'

export default function AIScoreStrip({ visible }: { visible: boolean }) {
  const { inputScore } = useHumaniserStore()
  
  if (!visible || inputScore === null) return null

  return (
    <div className="input-score-strip active">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div className="input-score-label">AI Score:</div>
        <div className="input-score-value">{inputScore}%</div>
      </div>
      <div className="input-score-track">
        <div className="input-score-fill" style={{ width: `${inputScore}%` }}></div>
      </div>
      <div className="input-detector-label" style={{ marginLeft: 'auto' }}>
        Analysed by <SleekBadge />
      </div>
    </div>
  )
}
