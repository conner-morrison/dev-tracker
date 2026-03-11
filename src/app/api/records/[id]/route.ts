import prisma from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const record = await prisma.record.findUnique({
      where: { id },
      include: {
        tasks: { orderBy: { order: "asc" } },
        previousMistakes: { include: { mistake: true } },
        review: {
          include: {
            taskReviews: { include: { task: true, links: true } },
            whatIDidMoreItems: { orderBy: { order: "asc" }, include: { links: { orderBy: { order: "asc" } } } },
            mistakeItems: { orderBy: { order: "asc" } }
          }
        }
      }
    })
    if (!record) return NextResponse.json({ error: "Not found" }, { status: 404 })
    return NextResponse.json(record)
  } catch (err) {
    console.error("[records GET]", err)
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

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await req.json()

    const writtenDate = body.writtenDate ? new Date(body.writtenDate) : undefined
    const weekEndDate = body.weekEndDate ? new Date(body.weekEndDate) : undefined

    const record = await prisma.record.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: body.title.trim() }),
        ...(writtenDate && { writtenDate }),
        ...(weekEndDate && { weekEndDate }),
        ...(body.weekNumber !== undefined && { weekNumber: body.weekNumber })
      },
      include: {
        tasks: { orderBy: { order: "asc" } },
        previousMistakes: { include: { mistake: true } },
        review: true
      }
    })

    if (body.tasks && Array.isArray(body.tasks)) {
      await prisma.recordTask.deleteMany({ where: { recordId: id } })
      await prisma.recordTask.createMany({
        data: body.tasks.map((label: string, order: number) => ({
          recordId: id,
          label: String(label).trim() || "Task",
          order
        }))
      }
      )
    }

    if (body.previousMistakeIds && Array.isArray(body.previousMistakeIds)) {
      await prisma.recordPreviousMistake.deleteMany({ where: { recordId: id } })
      if (body.previousMistakeIds.length > 0) {
        await prisma.recordPreviousMistake.createMany({
          data: body.previousMistakeIds.map((mistakeId: string) => ({ recordId: id, mistakeId }))
        })
      }
    }

    const updated = await prisma.record.findUnique({
      where: { id },
      include: {
        tasks: { orderBy: { order: "asc" } },
        previousMistakes: { include: { mistake: true } },
        review: true
      }
    })

    return NextResponse.json(updated ?? record)
  } catch {
    return NextResponse.json(
      { error: "Database unavailable. Is PostgreSQL running on localhost:5432?" },
      { status: 503 }
    )
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.record.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json(
      { error: "Database unavailable. Is PostgreSQL running on localhost:5432?" },
      { status: 503 }
    )
  }
}
