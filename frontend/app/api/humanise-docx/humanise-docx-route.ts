/**
 * frontend/app/api/humanise-docx/route.ts
 *
 * Handles .docx file humanisation requests from the frontend.
 *
 * Call chain:
 *   Frontend file input → POST /api/humanise-docx (multipart/form-data)
 *     → auth check (better-auth session)
 *     → word count estimate from filename/size (actual count from Python response header)
 *     → DB balance check (profiles.balance)
 *     → forward file to Python POST /humanize_docx
 *     → Python returns modified .docx as file download
 *     → deduct tokens in DB (token_ledger + profiles.balance)
 *     → write content_history row
 *     → stream .docx back to browser as file download
 *
 * Frontend usage:
 *   const formData = new FormData()
 *   formData.append("file", selectedFile)
 *   const res = await fetch("/api/humanise-docx", { method: "POST", body: formData })
 *   if (res.ok) {
 *     const blob = await res.blob()
 *     const url = URL.createObjectURL(blob)
 *     // trigger download
 *   }
 *
 * Token cost:
 *   Same rate as plain text: 1 token per word.
 *   Word count is returned by Python in the X-Words-Processed header.
 *   If the header is missing (shouldn't happen), falls back to 0 deduction.
 */

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { profiles, tokenLedger, contentHistory } from "@/lib/db/schema"
import { eq, sql } from "drizzle-orm"
import { headers } from "next/headers"
import { NextRequest, NextResponse } from "next/server"

const INFERENCE_BACKEND_URL =
  process.env.INFERENCE_BACKEND_URL || "http://127.0.0.1:8000"

export async function POST(req: NextRequest) {
  // ── 1. Auth check ──────────────────────────────────────────────────────────
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
  }
  const userId = session.user.id

  // ── 2. Parse multipart upload ──────────────────────────────────────────────
  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 })
  }

  const file = formData.get("file") as File | null
  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 })
  }

  if (!file.name.toLowerCase().endsWith(".docx")) {
    return NextResponse.json(
      { error: "Only .docx files are supported" },
      { status: 400 }
    )
  }

  // ── 3. DB balance check ────────────────────────────────────────────────────
  const [profile] = await db
    .select({ balance: profiles.balance })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1)

  if (!profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 })
  }

  // Require at least 1 token before we even start
  // (actual cost calculated after Python returns word count)
  if (profile.balance < 1) {
    return NextResponse.json(
      { error: "Insufficient tokens. Please top up to continue." },
      { status: 402 }
    )
  }

  // ── 4. Forward file to Python backend ─────────────────────────────────────
  const backendForm = new FormData()
  backendForm.append("file", file, file.name)

  let pythonRes: Response
  try {
    pythonRes = await fetch(`${INFERENCE_BACKEND_URL}/humanize_docx`, {
      method: "POST",
      body: backendForm,
    })
  } catch (err) {
    console.error("[humanise-docx] Backend unreachable:", err)
    return NextResponse.json(
      { error: "Humaniser service is unavailable. Please try again shortly." },
      { status: 503 }
    )
  }

  if (!pythonRes.ok) {
    const detail = await pythonRes.text()
    console.error("[humanise-docx] Backend error:", detail)
    return NextResponse.json(
      { error: "Humaniser failed to process the document." },
      { status: 502 }
    )
  }

  // ── 5. Read word count from Python response header ─────────────────────────
  // Python sets X-Words-Processed on the response so we know the exact cost.
  // If the header is missing for any reason, fall back to 0 (don't block user).
  const wordsProcessed = parseInt(
    pythonRes.headers.get("X-Words-Processed") || "0",
    10
  )

  // ── 6. Re-check balance against actual cost ────────────────────────────────
  if (wordsProcessed > 0 && profile.balance < wordsProcessed) {
    return NextResponse.json(
      {
        error: `Insufficient tokens. This document requires ${wordsProcessed} tokens but your balance is ${profile.balance}.`,
      },
      { status: 402 }
    )
  }

  // ── 7. Read the .docx bytes from Python ───────────────────────────────────
  const docxBytes = await pythonRes.arrayBuffer()

  // ── 8. Deduct tokens + write ledger + write content_history ───────────────
  if (wordsProcessed > 0) {
    try {
      await db.transaction(async (tx) => {
        // Deduct from balance
        await tx
          .update(profiles)
          .set({ balance: sql`${profiles.balance} - ${wordsProcessed}` })
          .where(eq(profiles.userId, userId))

        // Ledger entry
        await tx.insert(tokenLedger).values({
          userId,
          amount: -wordsProcessed,
          reason: "humanise_docx",
          metadata: JSON.stringify({ filename: file.name }),
        })

        // Content history row
        // We store a note rather than the full docx bytes — the user downloads
        // the file directly; we don't need to store it server-side.
        await tx.insert(contentHistory).values({
          userId,
          inputText: `[DOCX: ${file.name}]`,
          outputText: `[DOCX humanised: ${file.name.replace(".docx", "_humanised.docx")}]`,
          wordsProcessed,
          projectType: "docx",
        })
      })
    } catch (err) {
      // DB write failed — log it but still return the file to the user.
      // A failed ledger write is less bad than losing their work.
      console.error("[humanise-docx] DB deduction failed:", err)
    }
  }

  // ── 9. Stream .docx back to browser ───────────────────────────────────────
  const originalName = file.name.replace(/\.docx$/i, "")
  const downloadName = `${originalName}_humanised.docx`

  return new NextResponse(docxBytes, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${downloadName}"`,
      // Expose word count to frontend for balance refresh
      "X-Words-Processed": String(wordsProcessed),
    },
  })
}
