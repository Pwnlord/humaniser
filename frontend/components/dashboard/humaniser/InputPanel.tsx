'use client'
import { useState, useEffect, ChangeEvent, useRef } from 'react'
import { useHumaniserStore } from '@/store/humaniserStore'
import { useAIDetector } from '@/hooks/useAIDetector'
import { useFileParser } from '@/hooks/useFileParser'
import { getTextForDashboard, clearTextForDashboard } from '@/lib/sessionStorage'
import { WORD_MIN, TOKEN_RATIO, SUPPORTED_FILE_TYPES } from '@/lib/constants'
import IntensitySelector from './IntensitySelector'
import InputFooter from './InputFooter'
import HighlightView from './HighlightView'
import AIScoreStrip from './AIScoreStrip'
import SentenceLegend from './SentenceLegend'
import { Upload, X, Edit3 } from 'lucide-react'
import { useTokenStore } from '@/store/tokenStore'

export default function InputPanel() {
  const [mode, setMode] = useState<'edit' | 'highlight'>('edit')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    inputText, setInputText,
    wordCount, setWordCount,
    fileName, setFileName,
    setInputDetection, setStatus
  } = useHumaniserStore()

  const { detectAI, result, isLoading: isDetecting } = useAIDetector()
  const { parseFile } = useFileParser()
  const { setBalance } = useTokenStore()
  const [isHumanising, setIsHumanising] = useState(false)

  useEffect(() => {
    const pendingText = getTextForDashboard()
    if (pendingText?.text) {
      setInputText(pendingText.text)
      const words = pendingText.text.trim() === '' ? 0 : pendingText.text.trim().split(/\s+/).length
      setWordCount(words)
      clearTextForDashboard()
    }
  }, [setInputText, setWordCount])

  useEffect(() => {
    if (result && mode !== 'highlight') {
      setInputDetection(result.score, result.sentences)
      setMode('highlight')
    }
  }, [result, mode, setInputDetection])

  const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value
    setInputText(val)
    const words = val.trim() === '' ? 0 : val.trim().split(/\s+/).length
    setWordCount(words)
  }

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setFileName(file.name)
      const text = await parseFile(file)
      if (text) {
        setInputText(text)
        setWordCount(text.trim() === '' ? 0 : text.trim().split(/\s+/).length)
      }
    }
  }

  const handleCheckForAI = async () => {
    if (wordCount < WORD_MIN) return
    await detectAI(inputText)
  }

  const handleSwitchToEdit = () => {
    setMode('edit')
  }

  const handleHumanise = async () => {
    setIsHumanising(true)
    setStatus('humanising')

    try {
      const response = await fetch('/api/humanise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText,
          project_type: 'standard',
          max_length: 512,
        }),
      })

      if (!response.ok) {
        const errData = await response.json()
        throw new Error(errData.error || 'Humanisation failed.')
      }

      const data = await response.json()

      // Token balance: server is the source of truth.
      // Re-fetch the real balance after deduction instead of computing locally.
      const balanceRes = await fetch('/api/user/balance')
      if (balanceRes.ok) {
        const balanceData = await balanceRes.json()
        setBalance(balanceData.balance ?? 0)
      }

      setInputDetection(result?.score ?? 91, result?.sentences ?? [])
      useHumaniserStore.getState().setOutput(data.humanized_text, 12)

      const event = new CustomEvent('show-toast', {
        detail: { message: 'Document humanised successfully' },
      })
      window.dispatchEvent(event)

    } catch (error: any) {
      console.error(error)
      alert(error.message)
    } finally {
      setIsHumanising(false)
      setStatus('done')
    }
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span className="panel-label">Your Document</span>
          {fileName && (
            <div className="file-chip">
              <span>{fileName}</span>
              <X className="chip-remove" size={12} onClick={() => setFileName(null)} />
            </div>
          )}
        </div>
        <div className="panel-actions">
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept={SUPPORTED_FILE_TYPES} style={{ display: 'none' }} />
          {mode === 'highlight' && (
            <button className="panel-btn" onClick={handleSwitchToEdit}>
              <Edit3 size={12} />
              Edit Text
            </button>
          )}
          <button className="panel-btn" onClick={() => fileInputRef.current?.click()}>
            <Upload size={12} />
            Upload
          </button>
        </div>
      </div>

      {mode === 'edit' ? (
        <textarea
          className="panel-textarea"
          placeholder="Paste your document here or click Upload to select a file..."
          value={inputText}
          onChange={handleTextChange}
        />
      ) : (
        <HighlightView visible={true} />
      )}

      <AIScoreStrip visible={mode === 'highlight'} />
      <SentenceLegend visible={mode === 'highlight'} />
      <IntensitySelector />

      <InputFooter
        onCheckAI={handleCheckForAI}
        onHumanise={handleHumanise}
        isChecking={isDetecting}
        isHumanising={isHumanising}
        mode={mode}
      />
    </div>
  )
}
