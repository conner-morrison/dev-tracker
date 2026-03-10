import prisma from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const unfixedOnly = searchParams.get("unfixed") === "true"

  const where = unfixedOnly ? { fixed: false } : {}
  const mistakes = await prisma.mistake.findMany({
    where,
    orderBy: { createdAt: "desc" }
  })

  return NextResponse.json(mistakes)
}

export async function POST(req: Request) {
  const body = await req.json()
  const mistake = await prisma.mistake.create({
    data: {
      description: body.description ?? ""
    }
  })
  return NextResponse.json(mistake)
}
