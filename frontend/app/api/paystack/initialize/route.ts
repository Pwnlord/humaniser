import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { PRICING_TIERS } from "@/lib/constants"

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { tier, currency } = await req.json()
  const tierData = PRICING_TIERS[tier as keyof typeof PRICING_TIERS]
  if (!tierData) return NextResponse.json({ error: "Invalid tier" }, { status: 400 })

  const amount = tierData.prices[currency as "NGN" | "USD"]
  const paystackAmount = amount * 100

  try {
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: session.user.email,
        amount: paystackAmount,
        currency,
        callback_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?status=success`,
        metadata: {
          userId: session.user.id,
          tier,
          tokens: tierData.tokens,
          custom_fields: [
            { display_name: "User ID", variable_name: "user_id", value: session.user.id },
            { display_name: "Tokens", variable_name: "tokens", value: tierData.tokens },
          ],
        },
      }),
    })

    const data = await response.json()
    if (!data.status) return NextResponse.json({ error: data.message }, { status: 400 })

    return NextResponse.json({ url: data.data.authorization_url })
  } catch (error) {
    console.error("Paystack Init Error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}