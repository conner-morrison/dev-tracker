"use client"

import { use, useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"

type Task = { id: string; label: string; order: number }
type RecordData = {
  id: string
  title: string
  tasks: Task[]
  review?: {
    id: string
    reason: string | null
    taskReviews: Array<{
      id: string
      taskId: string
      done: boolean
      task: Task
      links: { id: string; url: string }[]
    }>
    whatIDidMoreItems: Array<{ id: string; order: number; label: string; links: { url: string }[] }>
    mistakeItems: Array<{
      id: string
      description: string
      fixed: boolean
      reason: string | null
      order: number
      isNewThisWeek: boolean
    }>
  }
}

type WhatIDidMoreForm = { label: string; links: string[] }

type MistakeItemForm = {
  description: string
  fixed: boolean
  reason: string
  isNewThisWeek: boolean
}

export default function CheckRecordPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id: resolvedId } = use(params)
  const router = useRouter()
  const [record, setRecord] = useState<RecordData | null>(null)
  const [previousWeekMistakes, setPreviousWeekMistakes] = useState<Array<{ description: string; reason: string }>>([])
  const [loading, setLoading] = useState(true)

  const [whatIDidMoreItems, setWhatIDidMoreItems] = useState<WhatIDidMoreForm[]>([{ label: "", links: [] }])
  const [reason, setReason] = useState("")
  const [mistakeItems, setMistakeItems] = useState<MistakeItemForm[]>([])
  const [taskReviews, setTaskReviews] = useState<Record<string, { done: boolean; links: string[] }>>({})
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    if (!resolvedId) return
    setLoadError(null)
    fetch(`/api/records/${resolvedId}/check-form`)
      .then((r) => {
        if (!r.ok) return r.json().then((d) => ({ error: d?.error ?? "Request failed", detail: d?.detail }))
        return r.json()
      })
      .then((d) => {
        if (d.error) {
          setRecord(null)
          setLoadError(d.detail ? `${d.error}: ${d.detail}` : d.error)
          return
        }
        setRecord(d.record)
        setPreviousWeekMistakes(d.previousWeekMistakes ?? [])

        const r = d.record
        if (r?.review) {
          setReason(r.review.reason ?? "")
          const items = (r.review.whatIDidMoreItems ?? []).map((x: { label: string; links?: { url: string }[] }) => ({
            label: x.label,
            links: (x.links ?? []).map((l: { url: string }) => l.url)
          }))
          setWhatIDidMoreItems(items.length ? items : [{ label: "", links: [] }])
          const mistakes: MistakeItemForm[] = (r.review.mistakeItems ?? []).map((m: { description: string; fixed: boolean; reason: string | null; isNewThisWeek: boolean }) => ({
            description: m.description,
            fixed: m.fixed,
            reason: m.reason ?? "",
            isNewThisWeek: m.isNewThisWeek
          }))
          setMistakeItems(mistakes.length ? mistakes : [])
          const tr: Record<string, { done: boolean; links: string[] }> = {}
          for (const trItem of r.review.taskReviews || []) {
            tr[trItem.taskId] = {
              done: trItem.done,
              links: (trItem.links || []).map((l: { url: string }) => l.url)
            }
          }
          setTaskReviews(tr)
        } else {
          setReason("")
          setWhatIDidMoreItems([{ label: "", links: [] }])
          // Automatically load mistakes from previous week record's non-fixed mistake items
          const prev = d.previousWeekMistakes ?? []
          setMistakeItems(
            prev.map((m: { description: string; reason: string }) => ({
              description: m.description,
              fixed: false,
              reason: m.reason ?? "",
              isNewThisWeek: false
            }))
          )
          const tr: Record<string, { done: boolean; links: string[] }> = {}
          for (const t of r?.tasks || []) {
            tr[t.id] = { done: false, links: [] }
          }
          setTaskReviews(tr)
        }
      })
      .finally(() => setLoading(false))
  }, [resolvedId])

  useEffect(() => {
    if (!record) return
    setTaskReviews((prev) => {
      const next = { ...prev }
      let changed = false
      for (const t of record.tasks) {
        if (!(t.id in next)) {
          next[t.id] = { done: false, links: [] }
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [record?.tasks])

  if (loading || !record) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center">
        {loading ? (
          <p className="text-zinc-500">Loading...</p>
        ) : (
          <div className="text-center">
            <p className="text-zinc-500 mb-4">{loadError || "Record not found."}</p>
            <Link href="/dashboard" className="text-blue-600 hover:underline">
              Back to Dashboard
            </Link>
          </div>
        )}
      </div>
    )
  }

  function addWhatIDidMore() {
    setWhatIDidMoreItems((prev) => [...prev, { label: "", links: [] }])
  }
  function setWhatIDidMoreLabel(i: number, value: string) {
    setWhatIDidMoreItems((prev) => {
      const next = [...prev]
      next[i] = { ...next[i], label: value }
      return next
    })
  }
  function setWhatIDidMoreLink(i: number, linkIndex: number, value: string) {
    setWhatIDidMoreItems((prev) => {
      const next = [...prev]
      const links = [...(next[i].links ?? [])]
      links[linkIndex] = value
      next[i] = { ...next[i], links }
      return next
    })
  }
  function addWhatIDidMoreLink(i: number) {
    setWhatIDidMoreItems((prev) => {
      const next = [...prev]
      next[i] = { ...next[i], links: [...(next[i].links ?? []), ""] }
      return next
    })
  }
  function removeWhatIDidMoreLink(i: number, linkIndex: number) {
    setWhatIDidMoreItems((prev) => {
      const next = [...prev]
      next[i] = {
        ...next[i],
        links: (next[i].links ?? []).filter((_, j) => j !== linkIndex)
      }
      return next
    })
  }
  function removeWhatIDidMore(i: number) {
    if (whatIDidMoreItems.length <= 1) return
    setWhatIDidMoreItems((prev) => prev.filter((_, j) => j !== i))
  }

  function addMistakeItem() {
    setMistakeItems((prev) => [...prev, { description: "", fixed: false, reason: "", isNewThisWeek: true }])
  }
  function setMistakeItem(i: number, field: keyof MistakeItemForm, value: string | boolean) {
    setMistakeItems((prev) => {
      const next = [...prev]
      next[i] = { ...next[i], [field]: value }
      return next
    })
  }
  function removeMistakeItem(i: number) {
    setMistakeItems((prev) => prev.filter((_, j) => j !== i))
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
    setTaskLinks(taskId, (taskReviews[taskId]?.links ?? []).filter((_, i) => i !== index))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!record) return
    setSaving(true)
    const payload = {
      reason: reason.trim() || null,
      whatIDidMoreItems: whatIDidMoreItems
        .map((s) => ({ label: s.label.trim(), links: (s.links ?? []).filter((u) => u.trim()) }))
        .filter((s) => s.label),
      mistakeItems: mistakeItems
        .filter((m) => m.description.trim())
        .map((m) => ({
          description: m.description.trim(),
          fixed: m.fixed,
          reason: m.reason.trim() || null,
          isNewThisWeek: m.isNewThisWeek
        })),
      taskReviews: record.tasks.map((t) => ({
        taskId: t.id,
        done: taskReviews[t.id]?.done ?? false,
        links: (taskReviews[t.id]?.links ?? []).filter((u) => u.trim())
      }))
    }
    const res = await fetch(`/api/records/${record.id}/review`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
    setSaving(false)
    if (res.ok) router.push(`/dashboard/records/${record.id}`)
  }

  const previousWeekMistakeItems = mistakeItems.filter((m) => !m.isNewThisWeek)
  const newThisWeekMistakeItems = mistakeItems.filter((m) => m.isNewThisWeek)

  function indexOfMistakeItem(isNewThisWeek: boolean, displayIndex: number): number {
    const indices = mistakeItems
      .map((m, i) => (m.isNewThisWeek === isNewThisWeek ? i : -1))
      .filter((i) => i >= 0)
    return indices[displayIndex] ?? 0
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
                  <label htmlFor={`done-${t.id}`} className="text-zinc-700 dark:text-zinc-300">
                    {t.label}
                  </label>
                </div>
                <div className="pl-6 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-zinc-500 dark:text-zinc-400">Links</span>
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
            <label className="block font-medium text-zinc-900 dark:text-zinc-100">
              Reason (optional)
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Overall reason or notes..."
              rows={3}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-medium text-zinc-900 dark:text-zinc-100">
                What I did more
              </h2>
              <button
                type="button"
                onClick={addWhatIDidMore}
                className="text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                + Add
              </button>
            </div>
            <ul className="space-y-3">
              {whatIDidMoreItems.map((item, i) => (
                <li key={i} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => setWhatIDidMoreLabel(i, e.target.value)}
                      placeholder="What I did more..."
                      className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => removeWhatIDidMore(i)}
                      className="rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-2 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700 shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="pl-0 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-zinc-500 dark:text-zinc-400">Links</span>
                      <button
                        type="button"
                        onClick={() => addWhatIDidMoreLink(i)}
                        className="text-sm font-medium text-blue-600 hover:text-blue-700"
                      >
                        + Add link
                      </button>
                    </div>
                    {(item.links ?? []).map((url, linkIdx) => (
                      <div key={linkIdx} className="flex gap-2">
                        <input
                          type="url"
                          value={url}
                          onChange={(e) => setWhatIDidMoreLink(i, linkIdx, e.target.value)}
                          placeholder="https://..."
                          className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-1.5 text-sm text-zinc-900 dark:text-zinc-100"
                        />
                        <button
                          type="button"
                          onClick={() => removeWhatIDidMoreLink(i, linkIdx)}
                          className="text-zinc-500 hover:text-red-600 shrink-0 self-center"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-6 space-y-4">
            <h2 className="font-medium text-zinc-900 dark:text-zinc-100">
              Mistakes
            </h2>

            {previousWeekMistakeItems.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Mistakes from previous week
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Check &quot;Fixed&quot; when corrected (registered as fixed). Leave unchecked to pile up with current week mistakes.
                </p>
                <ul className="space-y-3">
                  {previousWeekMistakeItems.map((m, idx) => {
                    const i = indexOfMistakeItem(false, idx)
                    return (
                      <li
                        key={i}
                        className="rounded-lg border border-zinc-200 dark:border-zinc-600 p-3 space-y-2"
                      >
                        <div className="flex gap-2 items-start">
                          <span className="flex-1 text-zinc-700 dark:text-zinc-300 py-2">{m.description}</span>
                          <label className="flex items-center gap-1.5 shrink-0 text-sm text-zinc-700 dark:text-zinc-300">
                            <input
                              type="checkbox"
                              checked={m.fixed}
                              onChange={(e) => setMistakeItem(i, "fixed", e.target.checked)}
                              className="rounded border-zinc-300"
                            />
                            Fixed
                          </label>
                          <button
                            type="button"
                            onClick={() => removeMistakeItem(i)}
                            className="text-zinc-500 hover:text-red-600 shrink-0"
                          >
                            Remove
                          </button>
                        </div>
                        <div>
                          <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">Reason</label>
                          <input
                            type="text"
                            value={m.reason}
                            onChange={(e) => setMistakeItem(i, "reason", e.target.value)}
                            placeholder="Reason (e.g. why not fixed)"
                            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-3 py-1.5 text-sm text-zinc-900 dark:text-zinc-100"
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  New mistakes this week
                </p>
                <button
                  type="button"
                  onClick={addMistakeItem}
                  className="text-sm font-medium text-blue-600 hover:text-blue-700"
                >
                  + Add mistake
                </button>
              </div>
              <ul className="space-y-4">
                {newThisWeekMistakeItems.map((m, idx) => {
                  const i = indexOfMistakeItem(true, idx)
                  return (
                    <li
                      key={i}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-600 p-3 space-y-2"
                    >
                      <div className="flex gap-2 items-start">
                        <input
                          type="text"
                          value={m.description}
                          onChange={(e) => setMistakeItem(i, "description", e.target.value)}
                          placeholder="Mistake description"
                          className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
                        />
                        <button
                          type="button"
                          onClick={() => removeMistakeItem(i)}
                          className="text-zinc-500 hover:text-red-600 shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                      <div>
                        <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">Reason</label>
                        <input
                          type="text"
                          value={m.reason}
                          onChange={(e) => setMistakeItem(i, "reason", e.target.value)}
                          placeholder="Reason (e.g. why not fixed)"
                          className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-3 py-1.5 text-sm text-zinc-900 dark:text-zinc-100"
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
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