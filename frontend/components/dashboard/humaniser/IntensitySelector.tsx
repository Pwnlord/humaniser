export default function IntensitySelector() {
  return (
    <div className="intensity-wrap">
      <div className="intensity-label">Document Type:</div>
      <div className="intensity-options" style={{ gap: '10px' }}>
        <div className="intensity-opt" style={{ padding: '6px 12px' }}>Final Year Project</div>
        <div className="intensity-opt" style={{ padding: '6px 12px' }}>Essay/Assignment</div>
        <div className="intensity-opt" style={{ padding: '6px 12px' }}>Personal Statement</div>
      </div>
    </div>
  )
}
