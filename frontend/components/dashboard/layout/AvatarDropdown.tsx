"use client"
import { useState, useRef, useEffect } from "react"
import { useSession, signOut } from "@/lib/auth-client"
import { useRouter } from "next/navigation"

export default function AvatarDropdown() {
  const { data: session } = useSession()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  if (!session?.user) return null

  const { name, email } = session.user
  const initials = name ? name[0].toUpperCase() : email ? email[0].toUpperCase() : "U"

  const handleSignOut = async () => {
    await signOut()
    router.push("/")
  }

  return (
    <div className="avatar-btn" ref={dropdownRef} onClick={() => setOpen(!open)}>
      {initials}

      {open && (
        <div className="avatar-dropdown open" onClick={(e) => e.stopPropagation()}>
          <div className="dropdown-user">
            <div className="dropdown-username">{name || "User"}</div>
            <div className="dropdown-email">{email}</div>
          </div>
          <div className="dropdown-item danger" onClick={handleSignOut}>
            Sign out
          </div>
        </div>
      )}
    </div>
  )
}