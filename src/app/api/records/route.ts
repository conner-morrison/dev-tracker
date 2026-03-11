import prisma from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get("q")?.trim() || ""

  try {
    const records = await prisma.record.findMany({
      orderBy: { weekEndDate: "desc" },
      include: {
        tasks: { orderBy: { order: "asc" } },
        previousMistakes: { include: { mistake: true } },
        review: true
      }
    })

    if (q) {
      const lower = q.toLowerCase()
      const filtered = records.filter(
        (r) =>
          r.title.toLowerCase().includes(lower) ||
          r.tasks.some((t) => t.label.toLowerCase().includes(lower))
      )
      return NextResponse.json(filtered)
    }

    return NextResponse.json(records)
  } catch {
    return NextResponse.json([])
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()

    const weekEndDate = body.weekEndDate ? new Date(body.weekEndDate) : getSunday(new Date())

    const firstRecord = await prisma.record.findFirst({ orderBy: { weekEndDate: "asc" } })
    const nextWeek =
      firstRecord == null
        ? 1
        : (await prisma.record.aggregate({ _max: { weekNumber: true } }))._max.weekNumber! + 1
    const writtenDate = body.writtenDate ? new Date(body.writtenDate) : weekEndDate
    const weekNumber = body.weekNumber ?? nextWeek

    const title =
      body.title?.trim() || `Week ${weekNumber}`

    const record = await prisma.record.create({
      data: {
        title,
        writtenDate,
        weekEndDate,
        weekNumber,
        tasks: {
          create: (body.tasks || []).map((label: string, order: number) => ({
            label: String(label).trim() || "Task",
            order
          }))
        },
        previousMistakes: body.previousMistakeIds?.length
          ? {
              create: body.previousMistakeIds.map((mistakeId: string) => ({ mistakeId }))
            }
          : undefined
      },
      include: {
        tasks: { orderBy: { order: "asc" } },
        previousMistakes: { include: { mistake: true } }
      }
    })

    return NextResponse.json(record)
  } catch {
    return NextResponse.json(
      { error: "Database unavailable. Is PostgreSQL running on localhost:5432?" },
      { status: 503 }
    )
  }
}

function getSunday(d: Date) {
  const x = new Date(d)
  const day = x.getDay()
  const diff = x.getDate() - day
  x.setDate(diff)
  x.setHours(0, 0, 0, 0)
  return x
}
