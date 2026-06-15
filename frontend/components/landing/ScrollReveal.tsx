"use client"
import { useEffect } from 'react'

export default function ScrollReveal({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const elements = document.querySelectorAll('.reveal')
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          setTimeout(() => entry.target.classList.add('visible'), i * 80)
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.08 })
    
    elements.forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  return <>{children}</>
}
