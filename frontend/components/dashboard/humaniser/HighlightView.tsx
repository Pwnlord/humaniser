'use client'
import { useHumaniserStore } from '@/store/humaniserStore'

export default function HighlightView({ visible }: { visible: boolean }) {
  const { inputSentences } = useHumaniserStore()

  if (!visible) return null

  return (
    <div className="highlight-view active">
      {inputSentences?.map((sentence, idx) => {
        const cls = sentence.score > 75 ? 'hl-high' : sentence.score > 40 ? 'hl-mixed' : 'hl-human'
        return (
          <span key={idx} className={`hl-sentence ${cls}`}>
            {sentence.text}{' '}
          </span>
        )
      })}
    </div>
  )
}
