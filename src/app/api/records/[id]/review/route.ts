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
        taskReviews: { include: { task: true, links: true } },
        whatIDidMoreItems: { orderBy: { order: "asc" }, include: { links: { orderBy: { order: "asc" } } } }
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
      whatIDidMore: null as string | null,
      reason: body.reason?.trim() || null,
      mistakesCorrected: null as string | null,
      mistakesNotCorrected: null as string | null,
      newMistakesMade: null as string | null
    }

    if (existing) {
      await prisma.recordTaskReview.deleteMany({ where: { reviewId: existing.id } })
      await prisma.reviewWhatIDidMore.deleteMany({ where: { reviewId: existing.id } })
      await prisma.reviewMistakeItem.deleteMany({ where: { reviewId: existing.id } })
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

    const review = await prisma.recordReview.findUnique({
      where: { recordId }
    })
    if (!review) return NextResponse.json({ error: "Review not found" }, { status: 500 })

    const taskReviews = (body.taskReviews || []) as Array<{
      taskId: string
      done: boolean
      links: string[]
    }>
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

    const whatIDidMoreItems = (body.whatIDidMoreItems || []) as Array<{ label?: string; links?: string[] } | string>
    for (let i = 0; i < whatIDidMoreItems.length; i++) {
      const raw = whatIDidMoreItems[i]
      const label = typeof raw === "string" ? raw.trim() : String(raw?.label ?? "").trim()
      if (!label) continue
      const linkStrings =
        typeof raw === "object" && raw && "links" in raw && Array.isArray(raw.links)
          ? (raw.links as string[]).map((u) => String(u).trim()).filter(Boolean)
          : []
      const item = await prisma.reviewWhatIDidMore.create({
        data: { reviewId: review.id, order: i, label }
      })
      if (linkStrings.length) {
        await prisma.reviewWhatIDidMoreLink.createMany({
          data: linkStrings.map((url, j) => ({ itemId: item.id, order: j, url }))
        })
      }
    }

    const mistakeItems = (body.mistakeItems || []) as Array<{
      description: string
      fixed: boolean
      reason: string
      isNewThisWeek: boolean
    }>
    for (let i = 0; i < mistakeItems.length; i++) {
      const m = mistakeItems[i]
      const description = String(m?.description ?? "").trim()
      if (!description) continue
      const fixed = !!m?.fixed
      const reason = m?.reason != null ? String(m.reason).trim() : null
      const isNewThisWeek = !!m?.isNewThisWeek

      const item = await prisma.reviewMistakeItem.create({
        data: {
          reviewId: review.id,
          description,
          fixed,
          reason: reason || null,
          order: i,
          isNewThisWeek
        }
      })

      const mistake = await prisma.mistake.findFirst({
        where: { description }
      })
      if (mistake) {
        await prisma.mistake.update({
          where: { id: mistake.id },
          data: { fixed }
        })
      } else {
        await prisma.mistake.create({
          data: { description, fixed }
        })
      }
    }

    const updated = await prisma.recordReview.findUnique({
      where: { recordId },
      include: {
        taskReviews: { include: { task: true, links: true } },
        whatIDidMoreItems: { orderBy: { order: "asc" }, include: { links: { orderBy: { order: "asc" } } } },
        mistakeItems: { orderBy: { order: "asc" } }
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
