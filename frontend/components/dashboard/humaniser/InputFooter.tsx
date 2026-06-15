'use client'

import { useHumaniserStore } from '@/store/humaniserStore'
import { WORD_MIN, TOKEN_RATIO } from '@/lib/constants'

interface InputFooterProps {
  onCheckAI: () => void
  onHumanise: () => void
  isChecking: boolean
  isHumanising: boolean
  mode: 'edit' | 'highlight'
}

export default function InputFooter({ onCheckAI, onHumanise, isChecking, isHumanising, mode }: InputFooterProps) {
  const { wordCount } = useHumaniserStore()
  const tokenCount = Math.ceil(wordCount * TOKEN_RATIO)

  let statusText = ''
  if (wordCount === 0) {
    statusText = 'Paste or upload a document to begin'
  } else if (wordCount < WORD_MIN) {
    statusText = `${wordCount} words · Add ${WORD_MIN - wordCount} more to humanise`
  } else {
    statusText = `${wordCount.toLocaleString()} words · ${tokenCount.toLocaleString()} tokens will be used · Ready to humanise`
  }

  const disabledStatus = wordCount < WORD_MIN || isChecking || isHumanising

  return (
    <div className="input-footer">
      <div>
        <div className="word-status" style={{ opacity: wordCount < WORD_MIN ? 0.6 : 1 }}>{statusText}</div>
        <div className="formats-hint">Supported formats: .txt, .pdf, .docx</div>
      </div>
      <div className="footer-btns">
        <button 
          className="check-ai-btn" 
          onClick={onCheckAI}
          disabled={disabledStatus}
        >
          {isChecking ? 'Checking...' : mode === 'highlight' ? '↺ Re-check' : 'Check for AI'}
        </button>
        <button 
          className="humanise-btn" 
          onClick={onHumanise}
          disabled={disabledStatus}
        >
          {isHumanising ? 'Humanising...' : 'Humanise My Text →'}
        </button>
      </div>
    </div>
  )
}
