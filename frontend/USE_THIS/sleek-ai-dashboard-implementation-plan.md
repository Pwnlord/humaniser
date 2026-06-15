# Sleek AI — Dashboard & Pricing Implementation Plan
**Visual Authority:** `sleek-ai-dashboard-v2.html` + `sleek-ai-pricing.html`  
**Stack:** Next.js 16.2.0 · React 19.2.4 · TypeScript · Tailwind CSS v4 · Framer Motion · Clerk · Stripe · Zustand · pdfjs-dist · mammoth

---

## Architecture Principles

- **Server Components by default.** Only components requiring browser APIs, state, or interactivity are `"use client"`.
- **Stripe for payments.** One-time payment checkout sessions. No subscriptions. Credits added to database on webhook confirmation.
- **Sleek AI Detector endpoint.** All AI score checks use `/api/detect` internally. Third-party detector names never shown to user.
- **Token ratio is configurable.** `TOKEN_RATIO = 1` in `lib/constants.ts`. Change once, applies everywhere.
- **sessionStorage for text transfer.** Text from landing page pre-fills dashboard input on first load.
- **Zustand for cross-component state.** Humaniser state, sidebar state, modal state all in dedicated stores.
- **No commented-out code shipped.** Every feature either works or is visibly marked Coming Soon.

---

## Pages at Launch

| Route | Purpose | Layout |
|---|---|---|
| `/dashboard` | Main humaniser workspace | Dashboard shell |
| `/dashboard/history` | Past documents | Dashboard shell |
| `/pricing` | Token purchase page | Standalone |
| `/payment-success` | Post-Stripe confirmation | Standalone |
| `/sign-in/[[...sign-in]]` | Clerk sign-in | Standalone |
| `/sign-up/[[...sign-up]]` | Clerk sign-up | Standalone |
| `/sso-callback` | Google OAuth handler | Standalone |
| `/sign-out` | Session clear + redirect | Standalone |
| `/api/detect` | AI detection endpoint (placeholder) | API route |
| `/api/stripe/checkout` | Create Stripe session | API route |
| `/api/stripe/webhook` | Handle Stripe events | API route |

---

## File Structure

```
app/
├── layout.tsx                          # Root: ClerkProvider, fonts, metadata, AuthModal
├── globals.css                         # ALL CSS from both HTML files
├── page.tsx                            # Landing page (existing — do not modify)
├── dashboard/
│   ├── layout.tsx                      # Dashboard shell: DashboardShell wrapper
│   ├── page.tsx                        # Humaniser workspace (server, composes panels)
│   └── history/
│       └── page.tsx                    # History page
├── pricing/
│   └── page.tsx                        # Pricing page (standalone)
├── payment-success/
│   └── page.tsx                        # Post-payment confirmation
├── sign-in/[[...sign-in]]/
│   └── page.tsx                        # Clerk SignIn component
├── sign-up/[[...sign-up]]/
│   └── page.tsx                        # Clerk SignUp component
├── sso-callback/
│   └── page.tsx                        # Clerk SSO handler
├── sign-out/
│   └── page.tsx                        # Signs out + redirects to /
└── api/
    ├── detect/
    │   └── route.ts                    # AI detection endpoint (placeholder)
    ├── stripe/
    │   ├── checkout/
    │   │   └── route.ts                # Create Stripe checkout session
    │   └── webhook/
    │       └── route.ts                # Handle payment.succeeded webhook

components/
├── landing/                            # EXISTING — do not modify
│   ├── AuthModal.tsx
│   ├── HeroWidget.tsx
│   └── ...
└── dashboard/
    ├── layout/
    │   ├── DashboardShell.tsx          # [use client] grid layout, sidebar + topbar
    │   ├── Sidebar.tsx                 # [use client] collapsible nav, localStorage persist
    │   ├── TopBar.tsx                  # [use client] logo, token pill, avatar dropdown
    │   └── AvatarDropdown.tsx          # [use client] username, email, sign out
    ├── humaniser/
    │   ├── InputPanel.tsx              # [use client] textarea, upload, word count, AI check
    │   ├── HighlightView.tsx           # [use client] sentence-level highlight display
    │   ├── AIScoreStrip.tsx            # [use client] input panel score + Sleek badge
    │   ├── SentenceLegend.tsx          # [server] red/amber/green legend
    │   ├── IntensitySelector.tsx       # [server] greyed out + Coming Soon badge
    │   ├── InputFooter.tsx             # [use client] word count + Check for AI + Humanise btn
    │   ├── OutputPanel.tsx             # [use client] score bars, output text, blur gate
    │   ├── AIScoreComparison.tsx       # [use client] before/after score bars + Sleek badge
    │   ├── BlurGate.tsx                # [use client] blur overlay + buy prompt
    │   └── OutputActions.tsx           # [use client] copy, download, word count label
    ├── onboarding/
    │   └── OnboardingTour.tsx          # [use client] 3-step overlay, localStorage flag
    ├── history/
    │   └── HistoryTable.tsx            # [use client] document list, re-open action
    └── shared/
        ├── TokenPill.tsx               # [use client] live balance display
        ├── SleekBadge.tsx              # [server] ✦ Sleek AI Detector badge
        └── Toast.tsx                   # [use client] post-humanise notification

components/
└── pricing/
    ├── PricingHero.tsx                 # [server] heading + trust badges
    ├── PricingCard.tsx                 # [use client] individual tier card + buy button
    ├── PricingGrid.tsx                 # [server] 4-card layout
    ├── GuaranteeStrip.tsx              # [server] guarantee + trust badges
    ├── FAQSection.tsx                  # [use client] toggleable FAQ items
    └── PricingHeader.tsx               # [use client] logo + back btn + balance display

store/
├── modalStore.ts                       # EXISTING
├── sidebarStore.ts                     # [NEW] isCollapsed, toggle — persisted to localStorage
├── humaniserStore.ts                   # [NEW] full humaniser state (see below)
└── tokenStore.ts                       # [NEW] balance, setBalance, deduct

hooks/
├── useFileParser.ts                    # EXISTING
├── useAIDetector.ts                    # [NEW] calls /api/detect, returns score + sentences
└── useTokenBalance.ts                  # [NEW] fetches balance from DB, updates tokenStore

lib/
├── constants.ts                        # EXISTING + new values
├── sessionStorage.ts                   # EXISTING
├── events.ts                           # EXISTING
├── tokenCalculator.ts                  # [NEW] wordCount × TOKEN_RATIO
└── stripe.ts                           # [NEW] Stripe client initialisation

middleware.ts                           # Clerk auth middleware (protect /dashboard/*)
next.config.ts                          # Updated with stripe + new config
.env.local.example                      # Updated with Stripe keys
package.json                            # Updated with Stripe dependency
```

---

## Proposed Changes

### [NEW] `app/dashboard/layout.tsx`
Server Component. Wraps all dashboard pages in `DashboardShell`. Protects route via Clerk — unauthenticated users redirected to `/sign-in`. Fetches initial token balance server-side from database and passes to shell.

```typescript
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import DashboardShell from '@/components/dashboard/layout/DashboardShell'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')

  return <DashboardShell>{children}</DashboardShell>
}
```

---

### [NEW] `app/dashboard/page.tsx`
Server Component. Composes the humaniser workspace. Reads pending text from sessionStorage on client mount (handled by `InputPanel`).

```typescript
import InputPanel from '@/components/dashboard/humaniser/InputPanel'
import OutputPanel from '@/components/dashboard/humaniser/OutputPanel'
import OnboardingTour from '@/components/dashboard/onboarding/OnboardingTour'

export default function DashboardPage() {
  return (
    <>
      <OnboardingTour />
      <div className="page-header">...</div>
      <div className="panels">
        <InputPanel />
        <OutputPanel />
      </div>
    </>
  )
}
```

---

### [NEW] `components/dashboard/layout/DashboardShell.tsx`
`"use client"`. The grid shell. Reads `sidebarStore` for collapsed state. Renders `TopBar`, `Sidebar`, and children in the CSS grid layout defined in `globals.css`.

```typescript
'use client'
import { useSidebarStore } from '@/store/sidebarStore'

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
```

---

### [NEW] `components/dashboard/layout/Sidebar.tsx`
`"use client"`. Collapsible sidebar. Persisted via Zustand `persist` middleware to `localStorage`.

**Behaviour:**
- Desktop: expanded by default, collapse button (gold circle, ‹/›) on sidebar edge
- Tablet ≤1024px: auto-collapsed to icons, collapse button hidden
- Active route highlighted with gold left border
- Nav items: Humaniser (`/dashboard`), History (`/dashboard/history`), Pricing (`/pricing` — new tab), Help

**Collapse button styling** — matches `sleek-ai-dashboard-v2.html` exactly:
```css
/* Gold filled circle, dark border, glow shadow */
width: 32px; height: 32px;
background: var(--gold);
border: 2px solid var(--black);
border-radius: 50%;
box-shadow: 0 0 0 1px var(--gold), 0 4px 12px rgba(201,168,76,0.4);
```

---

### [NEW] `components/dashboard/layout/TopBar.tsx`
`"use client"`. Fixed top bar. Reads token balance from `tokenStore`. Renders logo, `TokenPill`, and `AvatarDropdown`.

**Token Pill:** Live display of balance from `tokenStore`. Updates after humanising completes. Does NOT link anywhere — display only.

**Avatar Dropdown:** Shows username and email from Clerk `useUser()` hook. Sign Out calls `clerk.signOut()`.

---

### [NEW] `components/dashboard/humaniser/InputPanel.tsx`
`"use client"`. The most complex component. Full state:

```typescript
const [mode, setMode] = useState<'edit' | 'highlight'>('edit')
const [isChecking, setIsChecking] = useState(false)
const { inputText, setInputText, wordCount, setWordCount } = useHumaniserStore()
const { detectAI, score, sentences, isLoading: isDetecting } = useAIDetector()
```

**On mount — read sessionStorage:**
```typescript
useEffect(() => {
  const pending = getTextForDashboard()
  if (pending?.text) {
    setInputText(pending.text)
    clearTextForDashboard()
  }
}, [])
```

**Word count logic:**
```typescript
const WORD_MIN = 30
const TOKEN_RATIO = 1 // from lib/constants.ts

const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
  const val = e.target.value
  setInputText(val)
  const words = val.trim() === '' ? 0 : val.trim().split(/\s+/).length
  setWordCount(words)
}

const tokenCount = Math.ceil(wordCount * TOKEN_RATIO)

const statusText =
  wordCount === 0 ? 'Paste or upload a document to begin' :
  wordCount < WORD_MIN ? `${wordCount} words · Add ${WORD_MIN - wordCount} more to humanise` :
  `${wordCount.toLocaleString()} words · ${tokenCount.toLocaleString()} tokens will be used · Ready to humanise`
```

**Check for AI flow:**
```typescript
const handleCheckForAI = async () => {
  setIsChecking(true)
  // calls useAIDetector → POST /api/detect
  await detectAI(inputText)
  setMode('highlight')
  setIsChecking(false)
}

const handleSwitchToEdit = () => {
  setMode('edit')
  // resets detector state
}
```

**Renders (mode === 'edit'):**
- Panel header: "Your Document" label + file chip + ✎ Edit btn (hidden) + Upload btn
- `<textarea>` with live word count
- `IntensitySelector` (Coming Soon)
- `InputFooter` with word status + "Check for AI" btn + "Humanise My Text →" btn

**Renders (mode === 'highlight'):**
- Panel header: same + ✎ Edit btn (visible)
- `HighlightView` with sentence spans coloured by AI probability
- `AIScoreStrip` showing overall % + Sleek AI Detector badge
- `SentenceLegend` (High AI / Mixed / Human with colour dots)
- `IntensitySelector` (Coming Soon)
- `InputFooter` with "↺ Re-check" btn + "Humanise My Text →" btn

---

### [NEW] `components/dashboard/humaniser/HighlightView.tsx`
`"use client"`. Renders sentences as styled spans. Receives `sentences: Array<{ text: string; score: number }>` from `useAIDetector`.

```typescript
function getSentenceClass(score: number): string {
  if (score > 75) return 'hl-high'    // red background + red underline
  if (score > 40) return 'hl-mixed'   // amber background + amber underline
  return 'hl-human'                    // green background + green underline
}
```

Colour values match the screenshot exactly:
```css
--red:     #c0392b  /* High AI >75% */
--amber:   #b7600a  /* Mixed 40-75% */
--green:   #4caf7d  /* Human <40%  */
```

Legend shown below matches the screenshot: `● High AI (>75%)  ● Mixed (40–75%)  ● Human (<40%)`

---

### [NEW] `components/dashboard/humaniser/AIScoreComparison.tsx`
`"use client"`. The before/after score bars on the output panel. Both labelled with `SleekBadge`. No third-party detector names anywhere.

```typescript
// Before score
<div className="score-label">AI Score — Before</div>
<div className="score-value high">{scoreBefore}%</div>
<div className="score-track"><div className="score-fill high" style={{ width: `${scoreBefore}%` }} /></div>
<div className="score-detector-row">
  <span className="score-detectors">Analysed by</span>
  <SleekBadge />
</div>

// After score
<div className="score-label">AI Score — After</div>
<div className="score-value low">{scoreAfter}%</div>
<div className="score-track"><div className="score-fill low" style={{ width: `${scoreAfter}%` }} /></div>
<div className="score-detector-row">
  <span className="score-detectors">Verified by</span>
  <SleekBadge />
</div>
```

---

### [NEW] `components/dashboard/shared/SleekBadge.tsx`
Server Component. Reusable badge used wherever the inbuilt detector is referenced.

```typescript
export default function SleekBadge() {
  return (
    <span className="sleek-badge">
      ✦ Sleek AI Detector
    </span>
  )
}
```

---

### [NEW] `components/dashboard/humaniser/BlurGate.tsx`
`"use client"`. The blur overlay shown when user has insufficient tokens. Receives `wordCount` and `freeWordsUsed` as props. Shows correct locked word count.

```typescript
interface BlurGateProps {
  totalWords: number
  visibleWords: number // FREE_WORDS = 100
}
```

"Buy Tokens →" button opens `/pricing` in a new tab.

---

### [NEW] `components/dashboard/onboarding/OnboardingTour.tsx`
`"use client"`. 3-step overlay tour. Uses Framer Motion `AnimatePresence` for entrance animation.

**Steps:**
1. *"Welcome to Sleek AI"* — your AI humaniser
2. *"Paste or upload your document"* — .txt, .pdf, .docx
3. *"First 100 words are always free"* — buy tokens to unlock more

**localStorage flag:** `onboardingComplete = 'true'` — tour never shown again after dismissed.

```typescript
useEffect(() => {
  const done = localStorage.getItem('onboardingComplete')
  if (done) setVisible(false)
}, [])

const handleComplete = () => {
  localStorage.setItem('onboardingComplete', 'true')
  setVisible(false)
}
```

---

### [NEW] `hooks/useAIDetector.ts`
`"use client"` hook. Calls `/api/detect` with the input text. Returns overall score and per-sentence scores.

```typescript
interface DetectionResult {
  score: number
  sentences: Array<{
    text: string
    score: number
    classification: 'high' | 'mixed' | 'human'
  }>
}

export function useAIDetector() {
  const [result, setResult] = useState<DetectionResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const detectAI = async (text: string) => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      const data = await res.json()
      setResult(data)
    } catch (e) {
      setError('Detection failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return { detectAI, result, isLoading, error }
}
```

---

### [NEW] `app/api/detect/route.ts`
Placeholder API route. Returns mock data now. Replace body with real detector logic when backend is ready.

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { text } = await req.json()

  // TODO: Replace with real Sleek AI detector implementation
  // Placeholder: returns mock sentence-level scores
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text]

  const mockResult = {
    score: 91,
    sentences: sentences.map((s: string, i: number) => ({
      text: s.trim(),
      score: i % 3 === 2 ? 35 : i % 2 === 0 ? 88 : 55,
      classification: i % 3 === 2 ? 'human' : i % 2 === 0 ? 'high' : 'mixed',
    })),
  }

  return NextResponse.json(mockResult)
}
```

---

### [NEW] `store/humaniserStore.ts`

```typescript
import { create } from 'zustand'

type HumaniserStatus = 'idle' | 'detecting' | 'humanising' | 'done' | 'error'

interface HumaniserStore {
  // Input
  inputText: string
  wordCount: number
  tokenCount: number
  fileName: string | null

  // Detection
  inputScore: number | null
  inputSentences: Array<{ text: string; score: number; classification: string }> | null

  // Processing
  status: HumaniserStatus

  // Output
  outputText: string
  outputScore: number | null
  isBlurred: boolean

  // Actions
  setInputText: (text: string) => void
  setWordCount: (n: number) => void
  setTokenCount: (n: number) => void
  setFileName: (name: string | null) => void
  setInputDetection: (score: number, sentences: any[]) => void
  setStatus: (s: HumaniserStatus) => void
  setOutput: (text: string, score: number) => void
  reset: () => void
}
```

---

### [NEW] `store/sidebarStore.ts`
Persisted to `localStorage` via Zustand `persist` middleware.

```typescript
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SidebarStore {
  isCollapsed: boolean
  toggle: () => void
  setCollapsed: (val: boolean) => void
}

export const useSidebarStore = create<SidebarStore>()(
  persist(
    (set) => ({
      isCollapsed: false,
      toggle: () => set((s) => ({ isCollapsed: !s.isCollapsed })),
      setCollapsed: (val) => set({ isCollapsed: val }),
    }),
    { name: 'sleek-sidebar' }
  )
)
```

---

### [NEW] `store/tokenStore.ts`

```typescript
import { create } from 'zustand'

interface TokenStore {
  balance: number | null
  setBalance: (n: number) => void
  deduct: (n: number) => void
}

export const useTokenStore = create<TokenStore>((set) => ({
  balance: null,
  setBalance: (n) => set({ balance: n }),
  deduct: (n) => set((s) => ({ balance: s.balance !== null ? Math.max(0, s.balance - n) : null })),
}))
```

---

### [NEW] `app/pricing/page.tsx`
Server Component. Composes standalone pricing page — no sidebar, no dashboard shell.

Renders: `PricingHeader`, `PricingHero`, `PricingGrid` (4 cards), `GuaranteeStrip`, `FAQSection`, footer.

Current token balance shown in header via `TokenPill` — fetched server-side from DB using Clerk `userId`.

---

### [NEW] `components/pricing/PricingCard.tsx`
`"use client"`. Individual tier card. "Buy Now" button triggers Stripe checkout.

```typescript
const handleBuyNow = async () => {
  setIsLoading(true)
  try {
    const res = await fetch('/api/stripe/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier: props.tierId }),
    })
    const { url } = await res.json()
    // Open Stripe checkout in same tab
    // After payment: Stripe redirects to /payment-success
    window.location.href = url
  } catch {
    setIsLoading(false)
  }
}
```

**4 tiers as defined:**
| tierId | label | tokens | price | popular |
|---|---|---|---|---|
| `starter` | Starter | 5,000 | $4.99 | ✅ Most Popular |
| `semester` | Semester | 15,000 | $9.99 | — |
| `value` | Value | 40,000 | $19 | — |
| `bulk` | Bulk | 100,000 | $39 | — |

Popular card: gold border, `Most Popular` badge, crossed-out $7.99, solid gold button.
All others: outlined button, green savings badge.

---

### [NEW] `app/api/stripe/checkout/route.ts`
Creates a Stripe checkout session for one-time payment.

```typescript
import Stripe from 'stripe'
import { auth } from '@clerk/nextjs/server'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

const TIERS = {
  starter:  { tokens: 5000,   price: 499  },  // cents
  semester: { tokens: 15000,  price: 999  },
  value:    { tokens: 40000,  price: 1900 },
  bulk:     { tokens: 100000, price: 3900 },
}

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { tier } = await req.json()
  const tierData = TIERS[tier as keyof typeof TIERS]
  if (!tierData) return NextResponse.json({ error: 'Invalid tier' }, { status: 400 })

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    line_items: [{
      price_data: {
        currency: 'usd',
        product_data: {
          name: `Sleek AI — ${tierData.tokens.toLocaleString()} Tokens`,
          description: 'Tokens never expire. No subscription.',
        },
        unit_amount: tierData.price,
      },
      quantity: 1,
    }],
    metadata: {
      userId,
      tier,
      tokens: tierData.tokens,
    },
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/pricing`,
  })

  return NextResponse.json({ url: session.url })
}
```

---

### [NEW] `app/api/stripe/webhook/route.ts`
Handles `checkout.session.completed` event. Adds tokens to user balance in database.

```typescript
export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')!

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const { userId, tokens } = session.metadata!

    // TODO: Add tokens to user balance in your database
    // await db.user.update({ where: { clerkId: userId }, data: { tokens: { increment: Number(tokens) } } })
    console.log(`Add ${tokens} tokens to user ${userId}`)
  }

  return NextResponse.json({ received: true })
}
```

---

### [NEW] `app/payment-success/page.tsx`
`"use client"`. Auto-closes tab after 3 seconds. Falls back to redirect if `window.close()` is blocked.

```typescript
'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function PaymentSuccess() {
  const [countdown, setCountdown] = useState(3)
  const router = useRouter()

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer)
          // Try to close tab — works if opened via window.open()
          window.close()
          // Fallback if window.close() blocked
          setTimeout(() => router.push('/dashboard'), 500)
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [router])

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#080808' }}>
      {/* Gold animated checkmark + success message + countdown */}
      <div style={{ textAlign: 'center' }}>
        {/* Framer Motion animated checkmark */}
        <h2>Payment Successful</h2>
        <p>Your tokens have been added to your account.</p>
        <p>Returning to dashboard in {countdown}s...</p>
        <button onClick={() => { window.close(); router.push('/dashboard') }}>
          Go back now →
        </button>
      </div>
    </div>
  )
}
```

---

### [NEW] `app/dashboard/history/page.tsx`
Server Component. Renders `HistoryTable` with documents fetched from database.

**History table columns:** Document name · Date · Words · Tokens used · Re-open button

**Re-open:** Saves document text to `sessionStorage` then navigates to `/dashboard`. `InputPanel` reads it on mount — same mechanism as landing page transfer.

**Empty state:** *"No documents humanised yet"* + Go to Humaniser button.

---

### [UPDATED] `lib/constants.ts`

```typescript
export const WORD_MIN = 30
export const TOKEN_RATIO = 1          // 1 word = 1 token — change here to apply everywhere
export const FREE_WORDS = 100         // free words per document
export const SUPPORTED_FILE_TYPES = '.txt,.pdf,.doc,.docx'
export const TONE_DEFAULT = 'standard'

export const PRICING_TIERS = {
  starter:  { tokens: 5000,   price: 4.99,  label: 'Starter',  popular: true  },
  semester: { tokens: 15000,  price: 9.99,  label: 'Semester', popular: false },
  value:    { tokens: 40000,  price: 19,    label: 'Value',    popular: false },
  bulk:     { tokens: 100000, price: 39,    label: 'Bulk',     popular: false },
} as const
```

---

### [UPDATED] `.env.local.example`

```bash
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/dashboard

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Database (add when ready)
# DATABASE_URL=postgresql://...
```

---

### [UPDATED] `package.json`
Add Stripe dependency:

```json
"dependencies": {
  "stripe": "^16.0.0",
  "@stripe/stripe-js": "^4.0.0"
}
```

---

## Token Logic Rules

| Scenario | Behaviour |
|---|---|
| 0 tokens, 500-word doc | Humanise runs → 100 words visible → rest blurred → buy prompt shown |
| 300 tokens, 500-word doc | Humanise runs → 100 free + 300 token words visible → 100 words blurred → buy prompt |
| 600+ tokens, 500-word doc | Full output shown → 500 tokens deducted → balance updates in TopBar |
| 0 tokens, 25-word doc | Humanise button disabled (below 30-word minimum) |
| After Stripe payment | Webhook fires → tokens added to DB → next balance fetch returns updated total |
| Token balance display | Updates after humanising completes (not during) via `tokenStore.deduct()` |

---

## Implementation Order

Build strictly in this sequence to avoid missing dependency errors:

```
1.  package.json              — add stripe dependency, run npm install
2.  .env.local                — fill all keys (Clerk + Stripe + App URL)
3.  lib/constants.ts          — updated with all new values
4.  lib/stripe.ts             — Stripe client init
5.  store/sidebarStore.ts     — needed by DashboardShell + Sidebar
6.  store/tokenStore.ts       — needed by TopBar + OutputPanel
7.  store/humaniserStore.ts   — needed by InputPanel + OutputPanel
8.  hooks/useAIDetector.ts    — needed by InputPanel
9.  hooks/useTokenBalance.ts  — needed by TopBar
10. app/api/detect/route.ts   — placeholder AI detection endpoint
11. app/api/stripe/checkout/route.ts  — Stripe session creator
12. app/api/stripe/webhook/route.ts   — Stripe webhook handler
13. middleware.ts              — Clerk route protection for /dashboard/*
14. components/dashboard/shared/SleekBadge.tsx
15. components/dashboard/shared/TokenPill.tsx
16. components/dashboard/shared/Toast.tsx
17. components/dashboard/layout/AvatarDropdown.tsx
18. components/dashboard/layout/TopBar.tsx
19. components/dashboard/layout/Sidebar.tsx
20. components/dashboard/layout/DashboardShell.tsx
21. components/dashboard/humaniser/SentenceLegend.tsx
22. components/dashboard/humaniser/IntensitySelector.tsx
23. components/dashboard/humaniser/HighlightView.tsx
24. components/dashboard/humaniser/AIScoreStrip.tsx
25. components/dashboard/humaniser/AIScoreComparison.tsx
26. components/dashboard/humaniser/BlurGate.tsx
27. components/dashboard/humaniser/OutputActions.tsx
28. components/dashboard/humaniser/InputFooter.tsx
29. components/dashboard/humaniser/InputPanel.tsx
30. components/dashboard/humaniser/OutputPanel.tsx
31. components/dashboard/onboarding/OnboardingTour.tsx
32. components/dashboard/history/HistoryTable.tsx
33. components/pricing/PricingHeader.tsx
34. components/pricing/PricingHero.tsx
35. components/pricing/PricingCard.tsx
36. components/pricing/PricingGrid.tsx
37. components/pricing/GuaranteeStrip.tsx
38. components/pricing/FAQSection.tsx
39. app/dashboard/layout.tsx
40. app/dashboard/page.tsx
41. app/dashboard/history/page.tsx
42. app/pricing/page.tsx
43. app/payment-success/page.tsx
```

---

## Verification Plan

### Visual Fidelity
- [ ] Dashboard matches `sleek-ai-dashboard-v2.html` exactly — colours, fonts, spacing, layout
- [ ] Pricing page matches `sleek-ai-pricing.html` exactly
- [ ] Grain overlay visible on both pages
- [ ] Gold (#C9A84C) used consistently — no purple gradients, no generic AI aesthetics

### Dashboard — Layout
- [ ] Sidebar expanded by default on desktop
- [ ] Collapse button visible — gold circle, ‹ icon, glow shadow
- [ ] Clicking collapse → sidebar shrinks to icons only, button shows ›
- [ ] Collapse state persists on page refresh (localStorage)
- [ ] On tablet ≤1024px → sidebar auto-collapses to icons, collapse button hidden
- [ ] Avatar dropdown opens on click — shows username, email, sign out
- [ ] Token pill visible top right — shows balance from database

### Dashboard — Humaniser
- [ ] Text transferred from landing page pre-fills textarea on first load
- [ ] Typing updates word count and token count live
- [ ] Below 30 words: status shows "Add X more" in muted colour, Humanise disabled
- [ ] At 30+ words: status shows word + token count in gold, Humanise enabled
- [ ] Upload button triggers file picker (.txt, .pdf, .doc, .docx)
- [ ] File chip appears with filename after upload, × removes it
- [ ] Click "Check for AI" → 1.2s loading → switches to highlight view
- [ ] Highlight view: sentences coloured red/amber/green correctly
- [ ] Overall AI score strip visible below highlight with Sleek AI Detector badge
- [ ] Legend shows: High AI (>75%) / Mixed (40–75%) / Human (<40%)
- [ ] "✎ Edit" button appears — clicking returns to editable textarea
- [ ] Re-check button visible in highlight mode
- [ ] Intensity selector greyed out with Coming Soon badge — not clickable

### Dashboard — Output
- [ ] Before/after AI score bars both show "Sleek AI Detector" badge — no third-party names
- [ ] First 100 words visible, rest blurred
- [ ] Blur gate shows correct locked word count
- [ ] "Buy Tokens →" opens /pricing in new tab
- [ ] With sufficient tokens: full output visible, no blur gate
- [ ] Token balance updates after humanising completes
- [ ] Toast notification appears bottom-right after humanising

### Onboarding Tour
- [ ] Tour shows on first visit only
- [ ] 3 steps with progress dots
- [ ] Skip button dismisses tour
- [ ] Tour never shown again after dismissed (localStorage flag)

### Pricing Page
- [ ] Opens in new tab from sidebar Pricing nav item
- [ ] Header shows logo + back to dashboard + current token balance
- [ ] Starter ($4.99) card has gold border, Most Popular badge, crossed-out $7.99
- [ ] Savings badges shown on Semester (33%), Value (52%), Bulk (61%)
- [ ] FAQ items toggle open/closed, first one open by default
- [ ] Buy Now triggers Stripe checkout

### Stripe Payment Flow
- [ ] Click Buy Now → Stripe checkout opens
- [ ] Successful payment → redirected to /payment-success
- [ ] Payment success page shows animated checkmark + countdown
- [ ] Tab closes after 3s (or redirects to /dashboard if blocked)
- [ ] Token balance updated in database via webhook
- [ ] Next dashboard load shows updated balance

### API Routes
- [ ] `POST /api/detect` returns score + sentence-level classifications
- [ ] `POST /api/stripe/checkout` returns Stripe checkout URL
- [ ] `POST /api/stripe/webhook` processes `checkout.session.completed`
- [ ] All API routes return 401 for unauthenticated requests

### Responsive
- [ ] Desktop (>1024px): side-by-side panels, expanded sidebar
- [ ] Tablet (768–1024px): stacked panels, icons-only sidebar
- [ ] Mobile (<768px): single column, full-width buttons
- [ ] Pricing page: 2-column cards on tablet, 1-column on mobile
```
