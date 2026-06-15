import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { text } = await req.json()

  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text]

  const mockResult = {
    score: 91,
    sentences: sentences.map((s: string, i: number) => ({
      text: s.trim(),
      score: i % 3 === 2 ? 35 : i % 2 === 0 ? 88 : 55,
      classification: i % 3 === 2 ? "human" : i % 2 === 0 ? "high" : "mixed",
    })),
  }

  return NextResponse.json(mockResult)
}