import prisma from "@/lib/prisma"
import { NextResponse } from "next/server"

// GET: get review for a record
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: recordId } = await params
    const review = await prisma.recordReview.findUnique({
      where: { recordId },
      include: {
        taskReviews: { include: { task: true, links: true } }
      }
    })
    return NextResponse.json(review)
  } catch {
    return NextResponse.json(
      { error: "Database unavailable. Is PostgreSQL running on localhost:5432?" },
      { status: 503 }
    )
  }
}

// PUT: create or update review (check result)
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
  const { id: recordId } = await params
  const body = await req.json()

  const existing = await prisma.recordReview.findUnique({ where: { recordId } })

  const data = {
    whatIDidMore: body.whatIDidMore?.trim() || null,
    reason: body.reason?.trim() || null,
    mistakesCorrected: body.mistakesCorrected?.trim() || null,
    mistakesNotCorrected: body.mistakesNotCorrected?.trim() || null,
    newMistakesMade: body.newMistakesMade?.trim() || null
  }

  if (existing) {
    await prisma.recordTaskReview.deleteMany({ where: { reviewId: existing.id } })
    await prisma.recordReview.update({
      where: { id: existing.id },
      data
    })
  } else {
    await prisma.recordReview.create({
      data: {
        recordId,
        ...data
      }
    })
  }

  const taskReviews = (body.taskReviews || []) as Array<{
    taskId: string
    done: boolean
    links: string[]
  }>

  const review = await prisma.recordReview.findUnique({
    where: { recordId }
  })
  if (!review) return NextResponse.json({ error: "Review not found" }, { status: 500 })

  for (const tr of taskReviews) {
    const created = await prisma.recordTaskReview.create({
      data: {
        reviewId: review.id,
        taskId: tr.taskId,
        done: !!tr.done
      }
    })
    if (tr.links?.length) {
      await prisma.taskReviewLink.createMany({
        data: tr.links.map((url: string) => ({ taskReviewId: created.id, url: String(url).trim() }))
      })
    }
  }

  const updated = await prisma.recordReview.findUnique({
    where: { recordId },
    include: {
      taskReviews: { include: { task: true, links: true } }
    }
  })

  return NextResponse.json(updated)
  } catch {
    return NextResponse.json(
      { error: "Database unavailable. Is PostgreSQL running on localhost:5432?" },
      { status: 503 }
    )
  }
}
