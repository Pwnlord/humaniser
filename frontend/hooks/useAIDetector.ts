import { useState } from 'react'

interface DetectionResult {
  score: number
  sentences: Array<{
    text: string
    score: number
    classification: 'high' | 'mixed' | 'human'
  }>
}

export function useAIDetector() {
  const [result, setResult] = useState<DetectionResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const detectAI = async (text: string) => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      if (!res.ok) throw new Error('Detection API returned error')
      const data = await res.json()
      setResult(data)
    } catch (e: any) {
      setError(e.message || 'Detection failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return { detectAI, result, isLoading, error }
}
