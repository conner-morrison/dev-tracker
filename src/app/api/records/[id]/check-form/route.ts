import prisma from "@/lib/prisma"
import { NextResponse } from "next/server"

// GET: data for check form: record, current review, and previous week's non-fixed mistakes (from previous week record's review)
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: recordId } = await params

    const record = await prisma.record.findUnique({
      where: { id: recordId },
      include: {
        tasks: { orderBy: { order: "asc" } },
        review: {
          include: {
            taskReviews: { include: { task: true, links: true } },
            whatIDidMoreItems: { orderBy: { order: "asc" } },
            mistakeItems: { orderBy: { order: "asc" } }
          }
        }
      }
    })

    if (!record) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }

    const thisSunday = new Date(record.weekEndDate)
    const prevSunday = new Date(thisSunday)
    prevSunday.setDate(prevSunday.getDate() - 7)
    prevSunday.setHours(0, 0, 0, 0)
    const prevSundayEnd = new Date(prevSunday)
    prevSundayEnd.setDate(prevSundayEnd.getDate() + 1)

    const previousWeekRecord = await prisma.record.findFirst({
      where: {
        weekEndDate: {
          gte: prevSunday,
          lt: prevSundayEnd
        }
      },
      include: {
        review: {
          include: {
            mistakeItems: { where: { fixed: false }, orderBy: { order: "asc" } }
          }
        }
      }
    })

    const previousWeekMistakes =
      previousWeekRecord?.review?.mistakeItems?.map((m) => ({
        description: m.description,
        reason: m.reason ?? ""
      })) ?? []

    return NextResponse.json({
      record,
      previousWeekMistakes
    })
  } catch (err) {
    console.error("[check-form GET]", err)
    const message = err instanceof Error ? err.message : String(err)
    return NextResponse.json(
      {
        error: "Database error",
        detail: process.env.NODE_ENV === "development" ? message : undefined
      },
      { status: 503 }
    )
  }
}
