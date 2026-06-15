import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import { db } from "@/lib/db"
import { profiles, tokenLedger, purchases } from "@/lib/db/schema"
import { eq, sql } from "drizzle-orm"

export async function POST(req: NextRequest) {
  const body = await req.text()
  const signature = req.headers.get("x-paystack-signature")

  if (!signature) return NextResponse.json({ error: "No signature" }, { status: 400 })

  const hash = crypto
    .createHmac("sha512", process.env.PAYSTACK_SECRET_KEY!)
    .update(body)
    .digest("hex")

  if (hash !== signature) return NextResponse.json({ error: "Invalid signature" }, { status: 400 })

  const event = JSON.parse(body)

  if (event.event === "charge.success") {
    const { userId, tier, tokens } = event.data.metadata
    const reference = event.data.reference
    const amount = event.data.amount
    const currency = event.data.currency

    try {
      // 1. Credit the user balance
      await db
        .update(profiles)
        .set({ balance: sql`${profiles.balance} + ${tokens}`, updatedAt: new Date() })
        .where(eq(profiles.userId, userId))

      // 2. Log in ledger
      await db.insert(tokenLedger).values({
        id: crypto.randomUUID(),
        userId,
        amount: tokens,
        source: "purchase",
        refId: reference,
      })

      // 3. Record the purchase
      await db.insert(purchases).values({
        id: crypto.randomUUID(),
        userId,
        paystackReference: reference,
        packageName: tier,
        tokens,
        amount,
        currency,
        status: "success",
      })

      console.log(`[WEBHOOK] User ${userId} credited ${tokens} tokens (ref: ${reference})`)
    } catch (err) {
      console.error("[WEBHOOK] DB error:", err)
      return NextResponse.json({ error: "DB error" }, { status: 500 })
    }
  }

  return NextResponse.json({ received: true })
}