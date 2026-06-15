import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { profiles, tokenLedger, contentHistory } from "@/lib/db/schema"
import { eq, sql } from "drizzle-orm"
import { headers } from "next/headers"
import { TOKEN_RATIO } from "@/lib/constants"

// Backend URL — points to local dev server by default.
// Set INFERENCE_BACKEND_URL in .env.local to your RunPod endpoint:
//   INFERENCE_BACKEND_URL=https://api.runpod.ai/v2/2tz9ya011nmach
// Set RUNPOD_API_KEY in .env.local to your RunPod API key.
const BACKEND_URL = process.env.INFERENCE_BACKEND_URL ?? "http://127.0.0.1:8000"
const RUNPOD_API_KEY = process.env.RUNPOD_API_KEY ?? ""

// Detect RunPod endpoint by URL shape
const IS_RUNPOD = BACKEND_URL.includes("api.runpod.ai")

export async function POST(req: NextRequest) {
  // ── 1. Auth check ────────────────────────────────────────────────────────
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const userId = session.user.id

  // ── 2. Parse body ────────────────────────────────────────────────────────
  const body = await req.json()
  const text: string = body.text ?? ""
  if (!text.trim()) {
    return NextResponse.json({ error: "Text is required." }, { status: 400 })
  }

  const wordCount = text.trim().split(/\s+/).length
  const tokenCost = Math.ceil(wordCount * TOKEN_RATIO)

  // ── 3. Balance check (server-side — Zustand is UI-only) ──────────────────
  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.userId, userId),
  })

  const currentBalance = profile?.balance ?? 0

  if (currentBalance < tokenCost) {
    return NextResponse.json(
      {
        error: "Insufficient tokens. Please top up to continue.",
        required: tokenCost,
        balance: currentBalance,
      },
      { status: 402 }
    )
  }

  // ── 4. Call inference backend ────────────────────────────────────────────
  // RunPod serverless:  POST /runsync  { input: { text } }
  // Local FastAPI:      POST /humanize { text, project_type, max_length }
  let humanizedText: string
  try {
    const endpoint = IS_RUNPOD
      ? `${BACKEND_URL}/runsync`
      : `${BACKEND_URL}/humanize`

    const requestBody = IS_RUNPOD
      ? { input: { text } }
      : { text, project_type: body.project_type ?? "standard", max_length: body.max_length ?? 512 }

    const requestHeaders: Record<string, string> = {
      "Content-Type": "application/json",
    }
    if (IS_RUNPOD && RUNPOD_API_KEY) {
      requestHeaders["Authorization"] = `Bearer ${RUNPOD_API_KEY}`
    }

    const backendRes = await fetch(endpoint, {
      method: "POST",
      headers: requestHeaders,
      body: JSON.stringify(requestBody),
    })

    if (!backendRes.ok) {
      const err = await backendRes.json().catch(() => ({}))
      return NextResponse.json(
        { error: err.detail ?? err.error ?? "Inference backend error." },
        { status: backendRes.status }
      )
    }

    const backendData = await backendRes.json()

    // RunPod wraps output in { output: { humanized_text } }
    // Local FastAPI returns { humanized_text } directly
    humanizedText = IS_RUNPOD
      ? backendData.output?.humanized_text
      : backendData.humanized_text

    if (!humanizedText) {
      console.error("[humanise] Unexpected backend response:", backendData)
      return NextResponse.json(
        { error: "Inference returned an empty result. Please try again." },
        { status: 500 }
      )
    }
  } catch (err) {
    console.error("[humanise] Backend unreachable:", err)
    return NextResponse.json(
      { error: "Could not reach inference server. Please try again." },
      { status: 503 }
    )
  }

  // ── 5. Deduct tokens from DB ─────────────────────────────────────────────
  try {
    await db
      .update(profiles)
      .set({
        balance: sql`${profiles.balance} - ${tokenCost}`,
        updatedAt: new Date(),
      })
      .where(eq(profiles.userId, userId))

    // Ledger entry (negative amount = spend)
    await db.insert(tokenLedger).values({
      id: crypto.randomUUID(),
      userId,
      amount: -tokenCost,
      source: "humanise",
      refId: null,
    })

    // ── 6. Save to content history ─────────────────────────────────────────
    await db.insert(contentHistory).values({
      id: crypto.randomUUID(),
      userId,
      inputText: text,
      outputText: humanizedText,
      tokenCost,
    })
  } catch (dbErr) {
    // Inference succeeded — don't fail the user response.
    // Log the DB error and investigate separately.
    console.error("[humanise] DB write error:", dbErr)
  }

  // ── 7. Return to frontend ────────────────────────────────────────────────
  return NextResponse.json({
    original_text: text,
    humanized_text: humanizedText,
    words_processed: wordCount,
    tokens_deducted: tokenCost,
  })
}
