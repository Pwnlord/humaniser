'use client'
import { useHumaniserStore } from '@/store/humaniserStore'
import AIScoreComparison from './AIScoreComparison'
import BlurGate from './BlurGate'
import OutputActions from './OutputActions'
import { FREE_WORDS, TOKEN_RATIO } from '@/lib/constants'
import { useTokenStore } from '@/store/tokenStore'

export default function OutputPanel() {
  const { outputText, outputScore, inputScore, wordCount } = useHumaniserStore()
  const { balance } = useTokenStore()

  if (!outputText) {
    return (
      <div className="panel" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Your humanised text will appear here.</p>
      </div>
    )
  }

  const handleCopy = () => navigator.clipboard.writeText(outputText)
  const handleDownload = () => {
    const blob = new Blob([outputText], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'Sleek-AI-Humanised.txt'
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  const tokensAvailableForWords = balance !== null ? Math.floor(balance / TOKEN_RATIO) : 0
  const maxVisibleWords = FREE_WORDS + tokensAvailableForWords

  const isBlurred = wordCount > maxVisibleWords

  const words = outputText.trim() === '' ? [] : outputText.trim().split(/\s+/)
  const visibleWordsArr = isBlurred ? words.slice(0, maxVisibleWords) : words
  const blurredWordsArr = isBlurred ? words.slice(maxVisibleWords) : []

  const visibleText = visibleWordsArr.join(' ')
  const blurredText = blurredWordsArr.join(' ')

  return (
    <div className="panel" style={{ position: 'relative' }}>
      <AIScoreComparison scoreBefore={inputScore || 0} scoreAfter={outputScore || 0} />
      
      <div className="output-content">
        <div className="output-text">
          {visibleText}{' '}
          {isBlurred && (
            <span className="blur-text">{blurredText}</span>
          )}
        </div>
        
        {isBlurred && (
          <BlurGate totalWords={wordCount} visibleWords={maxVisibleWords} />
        )}
      </div>

      <OutputActions onCopy={handleCopy} onDownload={handleDownload} wordCount={wordCount} />
    </div>
  )
}
