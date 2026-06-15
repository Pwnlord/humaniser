'use client'

interface OutputActionsProps {
  onCopy: () => void
  onDownload: () => void
  wordCount: number
}

export default function OutputActions({ onCopy, onDownload, wordCount }: OutputActionsProps) {
  return (
    <div className="output-actions">
      <span className="word-status" style={{ marginRight: 'auto' }}>
        {wordCount} words
      </span>
      <button className="panel-btn" onClick={onCopy}>
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
        Copy
      </button>
      <button className="panel-btn" onClick={onDownload}>
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
        Download
      </button>
    </div>
  )
}
