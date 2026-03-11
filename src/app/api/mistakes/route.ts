import prisma from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const unfixedOnly = searchParams.get("unfixed") === "true"
  const beforeWeekEndDateRaw = searchParams.get("beforeWeekEndDate") // ISO date: only mistakes from reviews of records before this week

  try {
    const where: { fixed?: boolean; description?: { in: string[] } } = unfixedOnly ? { fixed: false } : {}

    if (unfixedOnly && beforeWeekEndDateRaw) {
      const beforeDate = new Date(beforeWeekEndDateRaw)
      beforeDate.setHours(0, 0, 0, 0)
      const descriptions = await prisma.reviewMistakeItem.findMany({
        where: {
          review: {
            record: {
              weekEndDate: { lt: beforeDate }
            }
          }
        },
        select: { description: true },
        distinct: ["description"]
      })
      const descSet = descriptions.map((d) => d.description)
      if (descSet.length === 0) {
        return NextResponse.json([])
      }
      where.description = { in: descSet }
    }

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
