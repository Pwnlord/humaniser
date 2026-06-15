'use client'
import { useSidebarStore } from '@/store/sidebarStore'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { PenSquare, History, CreditCard, HelpCircle } from 'lucide-react'

export default function Sidebar() {
  const { isCollapsed, toggle } = useSidebarStore()
  const pathname = usePathname()

  return (
    <aside className="sidebar">
      <div className="sidebar-nav">
        <Link href="/dashboard" className={`nav-item ${pathname === '/dashboard' ? 'active' : ''}`} style={{ textDecoration: 'none' }}>
          <div className="nav-icon"><PenSquare size={16} /></div>
          <span className="nav-label">Humaniser</span>
        </Link>
        <Link href="/dashboard/history" className={`nav-item ${pathname === '/dashboard/history' ? 'active' : ''}`} style={{ textDecoration: 'none' }}>
          <div className="nav-icon"><History size={16} /></div>
          <span className="nav-label">History</span>
        </Link>
        <div className="nav-divider"></div>
        <Link href="/pricing" target="_blank" className="nav-item" style={{ textDecoration: 'none' }}>
          <div className="nav-icon"><CreditCard size={16} /></div>
          <span className="nav-label">Buy Tokens</span>
        </Link>
        <a href="mailto:support@sleek.ai" className="nav-item" style={{ textDecoration: 'none' }}>
          <div className="nav-icon"><HelpCircle size={16} /></div>
          <span className="nav-label">Help & Support</span>
        </a>
      </div>
      <button className="collapse-btn" onClick={toggle}>
        {isCollapsed ? '›' : '‹'}
      </button>
    </aside>
  )
}
