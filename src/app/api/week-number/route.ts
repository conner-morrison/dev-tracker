import prisma from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const dateParam = searchParams.get("date")
  const date = dateParam ? new Date(dateParam) : new Date()

  const first = await prisma.record.findFirst({
    orderBy: { weekEndDate: "asc" },
    select: { weekEndDate: true }
  })

  if (!first) {
    return NextResponse.json({ weekNumber: 1, weekEndDate: null })
  }

  const sunday = getSunday(date)
  const count = await prisma.record.count({
    where: { weekEndDate: { lte: sunday } }
  })
  const weekNumber = count + 1

  return NextResponse.json({
    weekNumber,
    weekEndDate: sunday.toISOString().slice(0, 10)
  })
}

function getSunday(d: Date) {
  const x = new Date(d)
  const day = x.getDay()
  const diff = x.getDate() - day
  x.setDate(diff)
  x.setHours(0, 0, 0, 0)
  return x
}
