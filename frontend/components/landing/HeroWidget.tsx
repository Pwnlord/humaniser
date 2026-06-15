"use client"

import { useState, useRef, useEffect } from 'react'
import { useModalStore } from '@/store/modalStore'
import { useFileParser } from '@/hooks/useFileParser'
import { WORD_MIN, SUPPORTED_FILE_TYPES, TONE_DEFAULT } from '@/lib/constants'
import { saveTextForDashboard } from '@/lib/sessionStorage'

export default function HeroWidget() {
  const [text, setText] = useState('')
  const [wordCount, setWordCount] = useState(0)
  const [fileName, setFileName] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  
  const { openModal } = useModalStore()
  const { parseFile, isLoading: isParsing, error: parseError } = useFileParser()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value
    setText(val)
    setWordCount(val.trim() === '' ? 0 : val.trim().split(/\s+/).length)
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    setFileName(file.name)
    const result = await parseFile(file)
    if (result) {
      setText(result)
      setWordCount(result.trim() === '' ? 0 : result.trim().split(/\s+/).length)
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleRemoveFile = () => {
    setFileName(null)
    setText('')
    setWordCount(0)
  }

  useEffect(() => {
    const handler = () => {
      textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      setTimeout(() => textareaRef.current?.focus(), 600)
    }
    window.addEventListener('focusTextBox', handler)
    return () => window.removeEventListener('focusTextBox', handler)
  }, [])

  const handleHumanise = () => {
    saveTextForDashboard({ text, tone: TONE_DEFAULT })
    openModal()
  }

  const isReady = wordCount >= WORD_MIN
  const statusText = wordCount === 0
    ? 'Start typing or upload a file'
    : wordCount < WORD_MIN
    ? `${wordCount.toLocaleString()} words · Add ${WORD_MIN - wordCount} more to humanise`
    : `${wordCount.toLocaleString()} words · Ready to humanise`

  return (
    <div className="demo-widget">
      <div className="demo-toolbar">
        <span className="demo-toolbar-label">Paste or upload your text</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div className={`file-chip ${fileName ? 'visible' : ''}`}>
            <span className="file-name">{fileName}</span>
            <span className="file-remove" onClick={handleRemoveFile} title="Remove file">×</span>
          </div>
          <button className="upload-btn" onClick={() => fileInputRef.current?.click()}>
            <svg className="upload-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="16 16 12 12 8 16"></polyline>
              <line x1="12" y1="12" x2="12" y2="21"></line>
              <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"></path>
            </svg>
            Upload File
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            accept={SUPPORTED_FILE_TYPES} 
            style={{ display: 'none' }} 
            id="file-upload" 
          />
        </div>
      </div>

      <textarea
        ref={textareaRef}
        className="demo-textarea"
        value={text}
        onChange={handleTextChange}
        placeholder={parseError || isParsing ? (isParsing ? "Extracting text..." : parseError) : "Paste your AI-generated essay, paragraph, or draft here — any length, any subject..."}
        disabled={isParsing}
      />

      <div className="demo-footer">
        <div className="demo-footer-left">
          <div className={`word-status ${isReady ? 'ready' : ''}`}>{statusText}</div>
          <div className="file-formats">Supports .txt · .pdf · .doc / .docx</div>
        </div>
        <button 
          className="humanise-btn" 
          onClick={handleHumanise} 
          disabled={!isReady || isParsing}
        >
          Humanise My Text →
        </button>
      </div>
    </div>
  )
}
