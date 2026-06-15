'use client'
import TokenPill from '../shared/TokenPill'
import AvatarDropdown from './AvatarDropdown'
import Link from 'next/link'

export default function TopBar() {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <Link href="/dashboard" className="logo" style={{ textDecoration: 'none' }}>
          <span className="logo-icon">S</span><span className="logo-text">leek <span>AI</span></span>
        </Link>
      </div>
      <div className="topbar-right">
        <TokenPill />
        <AvatarDropdown />
      </div>
    </header>
  )
}
