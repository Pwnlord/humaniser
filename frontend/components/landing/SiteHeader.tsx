"use client"

import { dispatchFocusTextBox } from '@/lib/events'
import { motion } from 'framer-motion'

export default function SiteHeader() {
  return (
    <motion.header 
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="logo">Sleek<span>AI</span></div>
      <button 
        className="header-cta" 
        onClick={dispatchFocusTextBox}
      >
        Start Free →
      </button>
    </motion.header>
  )
}
