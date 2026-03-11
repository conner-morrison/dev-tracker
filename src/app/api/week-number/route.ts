import prisma from "@/lib/prisma"
import { NextResponse } from "next/server"

function getSunday(d: Date) {
  const x = new Date(d)
  const day = x.getDay()
  const diff = x.getDate() - day
  x.setDate(diff)
  x.setHours(0, 0, 0, 0)
  return x
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const dateParam = searchParams.get("date")
  const date = dateParam ? new Date(dateParam) : new Date()
  const sunday = getSunday(date)

  try {
    const first = await prisma.record.findFirst({
      orderBy: { weekEndDate: "asc" },
      select: { weekEndDate: true }
    })

    if (!first) {
      return NextResponse.json({ weekNumber: 1, weekEndDate: sunday.toISOString().slice(0, 10) })
    }

    const count = await prisma.record.count({
      where: { weekEndDate: { lte: sunday } }
    })
    const weekNumber = count + 1

    return NextResponse.json({
      weekNumber,
      weekEndDate: sunday.toISOString().slice(0, 10)
    })
  } catch {
    return NextResponse.json(
      { weekNumber: 1, weekEndDate: sunday.toISOString().slice(0, 10) },
      { status: 200 }
    )
  }
}
