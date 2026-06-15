'use client'

interface ToastProps {
  message: string
  visible: boolean
}

export default function Toast({ message, visible }: ToastProps) {
  if (!visible) return null

  return (
    <div className="toast">
      <span className="toast-check">✓</span>
      <span className="toast-strong">{message}</span>
    </div>
  )
}
