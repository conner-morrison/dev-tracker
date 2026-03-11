import prisma from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const unfixedOnly = searchParams.get("unfixed") === "true"

  try {
    const where = unfixedOnly ? { fixed: false } : {}
    const mistakes = await prisma.mistake.findMany({
      where,
      orderBy: { createdAt: "desc" }
    })
    return NextResponse.json(mistakes)
  } catch {
    return NextResponse.json([])
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const mistake = await prisma.mistake.create({
      data: {
        description: body.description ?? ""
      }
    })
    return NextResponse.json(mistake)
  } catch (e) {
    return NextResponse.json(
      { error: "Database unavailable. Is PostgreSQL running on localhost:5432?" },
      { status: 503 }
    )
  }
}
