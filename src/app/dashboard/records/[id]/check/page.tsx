"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"

type Task = { id: string; label: string; order: number }
type TaskReview = { taskId: string; done: boolean; links: { url: string }[] }
type Record = {
  id: string
  title: string
  tasks: Task[]
  previousMistakes: { id: string; mistake: { id: string; description: string } }[]
  review?: {
    id: string
    whatIDidMore: string | null
    reason: string | null
    mistakesCorrected: string | null
    mistakesNotCorrected: string | null
    newMistakesMade: string | null
    taskReviews: Array<{
      id: string
      taskId: string
      done: boolean
      task: Task
      links: { id: string; url: string }[]
    }>
  }
}

export default function CheckRecordPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const router = useRouter()
  const [record, setRecord] = useState<Record | null>(null)
  const [loading, setLoading] = useState(true)
  const [resolvedId, setResolvedId] = useState<string | null>(null)

  const [whatIDidMore, setWhatIDidMore] = useState("")
  const [reason, setReason] = useState("")
  const [mistakesCorrected, setMistakesCorrected] = useState("")
  const [mistakesNotCorrected, setMistakesNotCorrected] = useState("")
  const [newMistakesMade, setNewMistakesMade] = useState("")
  const [taskReviews, setTaskReviews] = useState<Record<string, { done: boolean; links: string[] }>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    params.then((p) => setResolvedId(p.id))
  }, [params])

  useEffect(() => {
    if (!resolvedId) return
    fetch(`/api/records/${resolvedId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          setRecord(null)
          return
        }
        setRecord(d)
        if (d.review) {
          setWhatIDidMore(d.review.whatIDidMore ?? "")
          setReason(d.review.reason ?? "")
          setMistakesCorrected(d.review.mistakesCorrected ?? "")
          setMistakesNotCorrected(d.review.mistakesNotCorrected ?? "")
          setNewMistakesMade(d.review.newMistakesMade ?? "")
          const tr: Record<string, { done: boolean; links: string[] }> = {}
          for (const trItem of d.review.taskReviews || []) {
            tr[trItem.taskId] = {
              done: trItem.done,
              links: (trItem.links || []).map((l: { url: string }) => l.url)
            }
          }
          setTaskReviews(tr)
        } else {
          const tr: Record<string, { done: boolean; links: string[] }> = {}
          for (const t of d.tasks || []) {
            tr[t.id] = { done: false, links: [] }
          }
          setTaskReviews(tr)
        }
      })
      .finally(() => setLoading(false))
  }, [resolvedId])

  useEffect(() => {
    if (!record) return
    const next: Record<string, { done: boolean; links: string[] }> = { ...taskReviews }
    let changed = false
    for (const t of record.tasks) {
      if (!(t.id in next)) {
        next[t.id] = { done: false, links: [] }
        changed = true
      }
    }
    if (changed) setTaskReviews(next)
  }, [record?.tasks])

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

  function setTaskDone(taskId: string, done: boolean) {
    setTaskReviews((prev) => ({
      ...prev,
      [taskId]: { ...(prev[taskId] ?? { done: false, links: [] }), done }
    }))
  }

  function setTaskLinks(taskId: string, links: string[]) {
    setTaskReviews((prev) => ({
      ...prev,
      [taskId]: { ...(prev[taskId] ?? { done: false, links: [] }), links }
    }))
  }

  function addLink(taskId: string) {
    const current = taskReviews[taskId]?.links ?? []
    setTaskLinks(taskId, [...current, ""])
  }

  function setLink(taskId: string, index: number, url: string) {
    const current = taskReviews[taskId]?.links ?? []
    const next = [...current]
    next[index] = url
    setTaskLinks(taskId, next)
  }

  function removeLink(taskId: string, index: number) {
    const current = taskReviews[taskId]?.links ?? []
    setTaskLinks(
      taskId,
      current.filter((_, i) => i !== index)
    )
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const payload = {
      whatIDidMore: whatIDidMore.trim() || null,
      reason: reason.trim() || null,
      mistakesCorrected: mistakesCorrected.trim() || null,
      mistakesNotCorrected: mistakesNotCorrected.trim() || null,
      newMistakesMade: newMistakesMade.trim() || null,
      taskReviews: record.tasks.map((t) => ({
        taskId: t.id,
        done: taskReviews[t.id]?.done ?? false,
        links: (taskReviews[t.id]?.links ?? []).filter((u) => u.trim())
      }))
    }
    await fetch(`/api/records/${record.id}/review`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
    setSaving(false)
    router.push(`/dashboard/records/${record.id}`)
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="border-b border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            href={`/dashboard/records/${record.id}`}
            className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300"
          >
            ← View record
          </Link>
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            Check: {record.title}
          </h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <form onSubmit={submit} className="space-y-6">
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-6 space-y-4">
            <h2 className="font-medium text-zinc-900 dark:text-zinc-100">
              Tasks — done or not
            </h2>
            {record.tasks.map((t) => (
              <div key={t.id} className="space-y-2">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id={`done-${t.id}`}
                    checked={taskReviews[t.id]?.done ?? false}
                    onChange={(e) => setTaskDone(t.id, e.target.checked)}
                    className="rounded border-zinc-300"
                  />
                  <label
                    htmlFor={`done-${t.id}`}
                    className="text-zinc-700 dark:text-zinc-300"
                  >
                    {t.label}
                  </label>
                </div>
                <div className="pl-6 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-zinc-500 dark:text-zinc-400">
                      Links
                    </span>
                    <button
                      type="button"
                      onClick={() => addLink(t.id)}
                      className="text-sm font-medium text-blue-600 hover:text-blue-700"
                    >
                      + Add link
                    </button>
                  </div>
                  {(taskReviews[t.id]?.links ?? []).map((url, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        type="url"
                        value={url}
                        onChange={(e) => setLink(t.id, i, e.target.value)}
                        placeholder="https://..."
                        className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-3 py-1.5 text-sm text-zinc-900 dark:text-zinc-100"
                      />
                      <button
                        type="button"
                        onClick={() => removeLink(t.id, i)}
                        className="text-zinc-500 hover:text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-6 space-y-4">
            <h2 className="font-medium text-zinc-900 dark:text-zinc-100">
              Review
            </h2>
            <div>
              <label className="block text-sm text-zinc-600 dark:text-zinc-400 mb-1">
                What I did more
              </label>
              <textarea
                value={whatIDidMore}
                onChange={(e) => setWhatIDidMore(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-600 dark:text-zinc-400 mb-1">
                Mistakes I corrected
              </label>
              <textarea
                value={mistakesCorrected}
                onChange={(e) => setMistakesCorrected(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-600 dark:text-zinc-400 mb-1">
                Mistakes I did not correct
              </label>
              <textarea
                value={mistakesNotCorrected}
                onChange={(e) => setMistakesNotCorrected(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-600 dark:text-zinc-400 mb-1">
                New mistakes I made
              </label>
              <textarea
                value={newMistakesMade}
                onChange={(e) => setNewMistakesMade(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-600 dark:text-zinc-400 mb-1">
                Reason (e.g. why something was not done)
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 text-white px-5 py-2 font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save check"}
            </button>
            <Link
              href={`/dashboard/records/${record.id}`}
              className="rounded-lg border border-zinc-300 dark:border-zinc-600 px-5 py-2 font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
            >
              Cancel
            </Link>
          </div>
        </form>
      </main>
    </div>
  )
}
