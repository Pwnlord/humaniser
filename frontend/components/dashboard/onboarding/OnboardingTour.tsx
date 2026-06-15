'use client'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function OnboardingTour() {
  const [visible, setVisible] = useState(false)
  const [step, setStep] = useState(1)

  useEffect(() => {
    const done = localStorage.getItem('onboardingComplete')
    if (!done) setVisible(true)
  }, [])

  const handleComplete = () => {
    localStorage.setItem('onboardingComplete', 'true')
    setVisible(false)
  }

  const nextStep = () => {
    if (step < 3) setStep(step + 1)
    else handleComplete()
  }

  if (!visible) return null

  return (
    <div className="tour-overlay" style={{ zIndex: 9999 }}>
      <AnimatePresence mode="wait">
        <motion.div 
          key={step}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          className="tour-card"
        >
          <div className="tour-step-indicator">
            <div className={`tour-dot ${step === 1 ? 'active' : ''}`} />
            <div className={`tour-dot ${step === 2 ? 'active' : ''}`} />
            <div className={`tour-dot ${step === 3 ? 'active' : ''}`} />
          </div>
          
          <div className="tour-eyebrow">
            {step === 1 ? 'STEP 1: WELCOME' : step === 2 ? 'STEP 2: ADD TEXT' : 'STEP 3: TOKENS'}
          </div>

          <h3>
            {step === 1 && <>Welcome to <em>Sleek AI</em></>}
            {step === 2 && <>Paste or upload <em>your document</em></>}
            {step === 3 && <>First 100 words <em>are always free</em></>}
          </h3>

          <p>
            {step === 1 && 'Your new workspace for bypassing AI detection. Get started by understanding how it works.'}
            {step === 2 && 'We accept .txt, .pdf, and .docx formats. Just drag and drop, or start pasting directly.'}
            {step === 3 && 'Try it out. If you like the results, buy tokens to unlock longer humanised texts.'}
          </p>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button className="panel-btn" onClick={handleComplete}>Skip</button>
            <button className="humanise-btn" onClick={nextStep}>
              {step === 3 ? 'Get Started' : 'Next →'}
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
