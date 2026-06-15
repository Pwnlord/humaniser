import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { profiles } from "@/lib/db/schema"
import { eq } from "drizzle-orm"
import { headers } from "next/headers"

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const profile = await db.query.profiles.findFirst({
      where: eq(profiles.userId, session.user.id),
    })

    return NextResponse.json({ balance: profile?.balance ?? 0 })
  } catch (error) {
    console.error("Failed to fetch user balance", error)
    return NextResponse.json({ error: "Failed to fetch balance" }, { status: 500 })
  }
}
