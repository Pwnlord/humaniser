"use client"

import { useState } from "react"
import { signIn, signUp } from "@/lib/auth-client"
import Link from "next/link"

export default function SignUpPage() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    const { error: err } = await signUp.email({ name, email, password, callbackURL: "/dashboard" })
    if (err) { setError(err.message ?? "Sign up failed"); setLoading(false) }
    else setSuccess(true)
  }

  const handleGoogleSignIn = async () => {
    setLoading(true)
    await signIn.social({ provider: "google", callbackURL: "/dashboard" })
  }

  if (success) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#080808" }}>
        <div style={{ textAlign: "center", maxWidth: "400px", padding: "2.5rem" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}></div>
          <h2 style={{ color: "#f5f2ec", fontWeight: 300, marginBottom: "0.75rem" }}>Check your inbox</h2>
          <p style={{ color: "#888880", fontSize: "0.9rem", lineHeight: 1.6 }}>
            We sent a verification link to <strong style={{ color: "#f5f2ec" }}>{email}</strong>.<br />
            Click it to activate your account and claim your 200 free tokens.
          </p>
          <Link href="/sign-in" style={{ display: "inline-block", marginTop: "1.5rem", color: "#c9a84c", fontSize: "0.85rem", textDecoration: "none" }}>
            Back to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#080808" }}>
      <div style={{ width: "100%", maxWidth: "400px", padding: "2.5rem", background: "#0f0f0f", border: "1px solid #1a1a1a", borderRadius: "8px" }}>
        <div style={{ marginBottom: "2rem", textAlign: "center" }}>
          <p style={{ color: "#c9a84c", fontSize: "0.75rem", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "0.75rem" }}>Free Account</p>
          <h1 style={{ color: "#f5f2ec", fontSize: "1.6rem", fontWeight: 300, margin: 0 }}>Start with <em>200 free tokens</em></h1>
        </div>

        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          style={{ width: "100%", background: "#F5F2EC", color: "#080808", fontWeight: 500, padding: "0.85rem", fontSize: "0.85rem", borderRadius: "2px", border: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.7rem", cursor: loading ? "not-allowed" : "pointer", marginBottom: "1.25rem" }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Continue with Google
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.25rem" }}>
          <div style={{ flex: 1, height: "1px", background: "#1a1a1a" }} />
          <span style={{ color: "#555", fontSize: "0.75rem" }}>or</span>
          <div style={{ flex: 1, height: "1px", background: "#1a1a1a" }} />
        </div>

        <form onSubmit={handleEmailSignUp} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          <input
            type="text" placeholder="Full name" value={name} onChange={e => setName(e.target.value)} required
            style={{ background: "#080808", border: "1px solid #1a1a1a", borderRadius: "2px", padding: "0.8rem 1rem", color: "#f5f2ec", fontSize: "0.85rem", outline: "none", width: "100%", boxSizing: "border-box" }}
          />
          <input
            type="email" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} required
            style={{ background: "#080808", border: "1px solid #1a1a1a", borderRadius: "2px", padding: "0.8rem 1rem", color: "#f5f2ec", fontSize: "0.85rem", outline: "none", width: "100%", boxSizing: "border-box" }}
          />
          <input
            type="password" placeholder="Password (min 8 characters)" value={password} onChange={e => setPassword(e.target.value)} required minLength={8}
            style={{ background: "#080808", border: "1px solid #1a1a1a", borderRadius: "2px", padding: "0.8rem 1rem", color: "#f5f2ec", fontSize: "0.85rem", outline: "none", width: "100%", boxSizing: "border-box" }}
          />
          {error && <p style={{ color: "#e05c5c", fontSize: "0.8rem", margin: 0 }}>{error}</p>}
          <button
            type="submit" disabled={loading}
            style={{ background: "#c9a84c", color: "#080808", fontWeight: 600, padding: "0.85rem", fontSize: "0.85rem", borderRadius: "2px", border: "none", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1 }}
          >
            {loading ? "Creating account..." : "Create Free Account"}
          </button>
        </form>

        <p style={{ color: "#555", fontSize: "0.8rem", textAlign: "center", marginTop: "1.5rem" }}>
          Already have an account?{" "}
          <Link href="/sign-in" style={{ color: "#c9a84c", textDecoration: "none" }}>Sign in</Link>
        </p>
      </div>
    </div>
  )
}