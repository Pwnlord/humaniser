export default function SentenceLegend({ visible }: { visible: boolean }) {
  return (
    <div className={`ai-legend ${visible ? 'active' : ''}`}>
      <div className="legend-item"><div className="legend-dot high"></div>High AI (&gt;75%)</div>
      <div className="legend-item"><div className="legend-dot mixed"></div>Mixed (40–75%)</div>
      <div className="legend-item"><div className="legend-dot human"></div>Human (&lt;40%)</div>
    </div>
  )
}
