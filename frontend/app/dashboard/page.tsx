'use client'
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import InputPanel from '@/components/dashboard/humaniser/InputPanel'
import OutputPanel from '@/components/dashboard/humaniser/OutputPanel'
import OnboardingTour from '@/components/dashboard/onboarding/OnboardingTour'
import { CheckCircle2, X } from 'lucide-react'

function DashboardContent() {
  const searchParams = useSearchParams()
  const [showToast, setShowToast] = useState(false)

  useEffect(() => {
    if (searchParams.get('status') === 'success') {
      setShowToast(true)
      // Auto-hide after 5 seconds
      const timer = setTimeout(() => setShowToast(false), 5000)
      return () => clearTimeout(timer)
    }
  }, [searchParams])

  return (
    <>
      <OnboardingTour />
      
      {showToast && (
        <div className="payment-toast">
          <CheckCircle2 size={18} />
          <span>Payment Successful! Your tokens have been added.</span>
          <button 
            onClick={() => setShowToast(false)}
            style={{ background: 'none', border: 'none', color: 'inherit', marginLeft: '0.5rem', cursor: 'pointer', display: 'flex' }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="page-header">
        <div>
          <h1 className="page-title">Workspace</h1>
          <p className="page-subtitle">Humanise your content to bypass AI detectors.</p>
        </div>
      </div>
      <div className="panels">
        <InputPanel />
        <OutputPanel />
      </div>
    </>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div>Loading dashboard...</div>}>
      <DashboardContent />
    </Suspense>
  )
}
