'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { saveTextForDashboard } from '@/lib/sessionStorage'

interface HistoryRow {
  id: string
  inputText: string
  outputText: string
  tokenCost: number
  createdAt: string
}

export default function HistoryTable() {
  const router = useRouter()
  const [documents, setDocuments] = useState<HistoryRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch('/api/history')
        if (!res.ok) throw new Error('Failed to load history.')
        const data = await res.json()
        setDocuments(data.history ?? [])
      } catch (e: any) {
        setError(e.message)
      } finally {
        setIsLoading(false)
      }
    }
    fetchHistory()
  }, [])

  const handleReopen = (row: HistoryRow) => {
    saveTextForDashboard({ text: row.outputText, tone: 'standard' })
    router.push('/dashboard')
  }

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric',
    })
  }

  const wordCount = (text: string) => text.trim().split(/\s+/).length

  const truncate = (text: string, max = 40) => {
    const words = text.trim().split(/\s+/)
    return words.length <= max ? text : words.slice(0, max).join(' ') + '…'
  }

  if (isLoading) {
    return (
      <div className="panel" style={{ alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Loading history...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="panel" style={{ alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{error}</p>
      </div>
    )
  }

  if (documents.length === 0) {
    return (
      <div className="panel" style={{ alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <h4 style={{ color: 'var(--white)', marginBottom: '0.5rem', fontSize: '1.2rem', fontFamily: "'Cormorant Garamond', serif" }}>
          No documents humanised yet
        </h4>
        <p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
          Your history will appear here once you start using the humaniser.
        </p>
        <button className="humanise-btn" onClick={() => router.push('/dashboard')}>
          Go to Humaniser →
        </button>
      </div>
    )
  }

  return (
    <div className="panel" style={{ padding: '1.5rem' }}>
      <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)', fontSize: '0.75rem', color: 'var(--muted)' }}>
            <th style={{ padding: '0.75rem 0' }}>Document</th>
            <th style={{ padding: '0.75rem 0' }}>Date</th>
            <th style={{ padding: '0.75rem 0' }}>Words</th>
            <th style={{ padding: '0.75rem 0' }}>Tokens Used</th>
            <th style={{ padding: '0.75rem 0' }}></th>
          </tr>
        </thead>
        <tbody>
          {documents.map((doc) => (
            <tr
              key={doc.id}
              style={{ borderBottom: '1px solid var(--border)', fontSize: '0.82rem' }}
            >
              <td style={{ padding: '0.75rem 0', color: 'var(--white)', maxWidth: '340px' }}>
                {truncate(doc.inputText)}
              </td>
              <td style={{ padding: '0.75rem 0.5rem', color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                {formatDate(doc.createdAt)}
              </td>
              <td style={{ padding: '0.75rem 0.5rem', color: 'var(--muted)' }}>
                {wordCount(doc.inputText).toLocaleString()}
              </td>
              <td style={{ padding: '0.75rem 0.5rem', color: 'var(--muted)' }}>
                {doc.tokenCost.toLocaleString()}
              </td>
              <td style={{ padding: '0.75rem 0', textAlign: 'right' }}>
                <button
                  className="panel-btn"
                  onClick={() => handleReopen(doc)}
                >
                  Reopen →
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
