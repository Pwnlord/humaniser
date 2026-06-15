'use client'
import { useSidebarStore } from '@/store/sidebarStore'
import TopBar from './TopBar'
import Sidebar from './Sidebar'

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const { isCollapsed } = useSidebarStore()

  return (
    <div className={`shell ${isCollapsed ? 'collapsed' : ''}`} id="shell">
      <TopBar />
      <Sidebar />
      <main className="main">{children}</main>
    </div>
  )
}
