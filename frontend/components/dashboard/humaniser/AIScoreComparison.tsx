'use client'
import SleekBadge from '../shared/SleekBadge'

interface Props {
  scoreBefore: number
  scoreAfter: number
}

export default function AIScoreComparison({ scoreBefore, scoreAfter }: Props) {
  return (
    <div className="ai-score-bar">
      <div className="score-item">
        <div className="score-label">AI Score — Before</div>
        <div className="score-value high">{scoreBefore}%</div>
        <div className="score-track"><div className="score-fill high" style={{ width: `${scoreBefore}%` }} /></div>
        <div className="score-detector-row">
          <span className="score-detectors">Analysed by</span>
          <SleekBadge />
        </div>
      </div>
      <div className="score-item" style={{ borderRight: 'none' }}>
        <div className="score-label">AI Score — After</div>
        <div className="score-value low">{scoreAfter}%</div>
        <div className="score-track"><div className="score-fill low" style={{ width: `${scoreAfter}%` }} /></div>
        <div className="score-detector-row">
          <span className="score-detectors">Verified by</span>
          <SleekBadge />
        </div>
      </div>
    </div>
  )
}
