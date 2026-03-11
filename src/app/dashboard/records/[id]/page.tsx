"use client"

import { use, useState, useEffect } from "react"
import Link from "next/link"

type Task = { id: string; label: string; order: number }
type Mistake = { id: string; description: string; fixed: boolean }
type PreviousMistake = { id: string; mistakeId: string; mistake: Mistake }
type Record = {
  id: string
  title: string
  writtenDate: string
  weekEndDate: string
  weekNumber: number
  tasks: Task[]
  previousMistakes: PreviousMistake[]
  review?: {
    whatIDidMore: string | null
    reason: string | null
    whatIDidMoreItems: Array<{ id: string; order: number; label: string; links: { url: string }[] }>
    mistakeItems: Array<{
      id: string
      description: string
      fixed: boolean
      reason: string | null
      order: number
    }>
    taskReviews: Array<{
      taskId: string
      done: boolean
      task: Task
      links: { url: string }[]
    }>
  }
}

export default function ViewRecordPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id: resolvedId } = use(params)
  const [record, setRecord] = useState<Record | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!resolvedId) return
    fetch(`/api/records/${resolvedId}`)
      .then((r) => r.json())
      .then((d) => (d.error ? setRecord(null) : setRecord(d)))
      .finally(() => setLoading(false))
  }, [resolvedId])

  if (loading || !record) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center">
        {loading ? (
          <p className="text-zinc-500">Loading...</p>
        ) : (
          <div className="text-center">
            <p className="text-zinc-500 mb-4">Record not found.</p>
            <Link href="/dashboard" className="text-blue-600 hover:underline">
              Back to Dashboard
            </Link>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="border-b border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300"
          >
            ← Dashboard
          </Link>
          <div className="flex gap-2">
            <Link
              href={`/dashboard/records/${record.id}/check`}
              className="rounded border border-zinc-300 dark:border-zinc-600 px-3 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
            >
              Check
            </Link>
            <Link
              href={`/dashboard/records/${record.id}/edit`}
              className="rounded border border-zinc-300 dark:border-zinc-600 px-3 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
            >
              Edit
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
              {record.title}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              Week end (Sunday): {record.weekEndDate.slice(0, 10)}
            </p>
          </div>

          <div>
            <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Tasks scheduled
            </h2>
            <ul className="list-disc list-inside space-y-1 text-zinc-700 dark:text-zinc-300">
              {record.tasks.map((t) => (
                <li key={t.id}>{t.label}</li>
              ))}
            </ul>
          </div>

          {record.previousMistakes.length > 0 && (
            <div>
              <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Mistakes from previous work
              </h2>
              <ul className="list-disc list-inside space-y-1 text-zinc-700 dark:text-zinc-300">
                {record.previousMistakes.map((pm) => (
                  <li key={pm.id}>{pm.mistake.description}</li>
                ))}
              </ul>
            </div>
          )}

          {record.review && (
            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-700 space-y-4">
              <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Check result
              </h2>
              {record.review.whatIDidMoreItems?.length > 0 && (
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">What I did more</p>
                  <ul className="space-y-1 text-zinc-700 dark:text-zinc-300">
                    {record.review.whatIDidMoreItems.map((item) => (
                      <li key={item.id}>
                        {item.label}
                        {item.links?.length > 0 && (
                          <span className="ml-2 text-xs">
                            {item.links.map((l, i) => (
                              <a
                                key={i}
                                href={l.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline ml-1"
                              >
                                Link
                              </a>
                            ))}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {record.review.mistakeItems?.length > 0 && (
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">Mistakes</p>
                  <ul className="space-y-2">
                    {record.review.mistakeItems.map((m) => (
                      <li key={m.id} className="rounded border border-zinc-200 dark:border-zinc-600 p-2">
                        <span className={m.fixed ? "text-zinc-700 dark:text-zinc-300" : "text-zinc-600 dark:text-zinc-400"}>
                          {m.fixed ? "✓ Fixed" : "○ Not fixed"}: {m.description}
                        </span>
                        {m.reason && (
                          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 ml-4">Reason: {m.reason}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {record.review.reason && (
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">Reason</p>
                  <p className="text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                    {record.review.reason}
                  </p>
                </div>
              )}
              {record.review.taskReviews?.length > 0 && (
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">Tasks</p>
                  <ul className="space-y-2">
                    {record.review.taskReviews.map((tr) => (
                      <li key={tr.taskId} className="flex items-center gap-2">
                        <span className={tr.done ? "text-zinc-700 dark:text-zinc-300" : "text-zinc-500 dark:text-zinc-400"}>
                          {tr.done ? "✓" : "○"} {tr.task.label}
                        </span>
                        {tr.links?.length > 0 && (
                          <span className="text-xs">
                            {tr.links.map((l, i) => (
                              <a
                                key={i}
                                href={l.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline ml-2"
                              >
                                Link
                              </a>
                            ))}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
