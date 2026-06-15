import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { contentHistory } from "@/lib/db/schema"
import { eq, desc } from "drizzle-orm"
import { headers } from "next/headers"

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const rows = await db
      .select()
      .from(contentHistory)
      .where(eq(contentHistory.userId, session.user.id))
      .orderBy(desc(contentHistory.createdAt))
      .limit(50)

    return NextResponse.json({ history: rows })
  } catch (err) {
    console.error("[history] DB error:", err)
    return NextResponse.json({ error: "Failed to fetch history." }, { status: 500 })
  }
}
