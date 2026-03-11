"use client"

import { use, useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"

type Task = { id: string; label: string; order: number }
type Mistake = { id: string; description: string; fixed: boolean }
type PreviousMistake = { id: string; mistakeId: string; mistake: Mistake }
type RecordData = {
  id: string
  title: string
  writtenDate: string
  weekEndDate: string
  weekNumber: number
  tasks: Task[]
  previousMistakes: PreviousMistake[]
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
type TaskReviewForm = { done: boolean; links: string[] }

export default function EditRecordPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id: resolvedId } = use(params)
  const router = useRouter()
  const [record, setRecord] = useState<RecordData | null>(null)
  const [previousWeekMistakes, setPreviousWeekMistakes] = useState<Array<{ description: string; reason: string }>>([])
  const [unfixedMistakes, setUnfixedMistakes] = useState<Mistake[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Record form (new record form fields)
  const [weekEndDate, setWeekEndDate] = useState("")
  const [tasks, setTasks] = useState<string[]>([])
  const [previousMistakeIds, setPreviousMistakeIds] = useState<string[]>([])

  // Check/review form — task reviews by index (parallel to tasks array)
  const [taskReviewsByIndex, setTaskReviewsByIndex] = useState<TaskReviewForm[]>([])
  const [reason, setReason] = useState("")
  const [whatIDidMoreItems, setWhatIDidMoreItems] = useState<WhatIDidMoreForm[]>([{ label: "", links: [] }])
  const [mistakeItems, setMistakeItems] = useState<MistakeItemForm[]>([])

  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!resolvedId) return
    setLoadError(null)
    fetch(`/api/records/${resolvedId}/check-form`)
      .then((r) => (r.ok ? r.json() : r.json().then((d) => ({ error: d?.error ?? "Request failed" }))))
      .then((checkData) => {
        if (checkData.error) {
          setRecord(null)
          setLoadError(checkData.error)
          setUnfixedMistakes([])
          return
        }
        const r: RecordData = checkData.record
        const beforeDate = r?.weekEndDate ? new Date(r.weekEndDate).toISOString().slice(0, 10) : ""
        return beforeDate
          ? fetch(`/api/mistakes?unfixed=true&beforeWeekEndDate=${encodeURIComponent(beforeDate)}`).then((res) =>
              res.json().then((mistakes) => ({ checkData, mistakes }))
            )
          : Promise.resolve({ checkData, mistakes: [] })
      })
      .then((result) => {
        if (!result) return
        const { checkData, mistakes } = result
        const r: RecordData = checkData.record
      const prevMistakes = checkData.previousWeekMistakes ?? []
      setRecord(r)
      setPreviousWeekMistakes(prevMistakes)
      setUnfixedMistakes(Array.isArray(mistakes) ? mistakes : [])

      setWeekEndDate(r.weekEndDate?.slice(0, 10) ?? "")
      const taskLabels = r.tasks?.length ? r.tasks.map((t: Task) => t.label) : [""]
      setTasks(taskLabels)
      setPreviousMistakeIds(r.previousMistakes?.map((pm: PreviousMistake) => pm.mistakeId) ?? [])

      if (r.review) {
        setReason(r.review.reason ?? "")
        const items = (r.review.whatIDidMoreItems ?? []).map(
          (x: { label: string; links?: { url: string }[] }) => ({
            label: x.label,
            links: (x.links ?? []).map((l: { url: string }) => l.url)
          })
        )
        setWhatIDidMoreItems(items.length ? items : [{ label: "", links: [] }])
        setMistakeItems(
          (r.review.mistakeItems ?? []).map(
            (m: { description: string; fixed: boolean; reason: string | null; isNewThisWeek: boolean }) => ({
              description: m.description,
              fixed: m.fixed,
              reason: m.reason ?? "",
              isNewThisWeek: m.isNewThisWeek
            })
          )
        )
        const byIndex: TaskReviewForm[] = r.tasks.map((t) => {
          const tr = r.review!.taskReviews?.find((tr) => tr.taskId === t.id)
          return tr
            ? {
                done: tr.done,
                links: (tr.links ?? []).map((l: { url: string }) => l.url)
              }
            : { done: false, links: [] }
        })
        setTaskReviewsByIndex(byIndex)
      } else {
        setReason("")
        setWhatIDidMoreItems([{ label: "", links: [] }])
        setMistakeItems(
          prevMistakes.map((m: { description: string; reason: string }) => ({
            description: m.description,
            fixed: false,
            reason: m.reason ?? "",
            isNewThisWeek: false
          }))
        )
        setTaskReviewsByIndex(taskLabels.map(() => ({ done: false, links: [] })))
      }
    })
    .finally(() => setLoading(false))
  }, [resolvedId])

  useEffect(() => {
    if (tasks.length !== taskReviewsByIndex.length) {
      setTaskReviewsByIndex((prev) => {
        const next = tasks.map((_, i) => prev[i] ?? { done: false, links: [] })
        return next
      })
    }
  }, [tasks.length])

  function addTask() {
    setTasks((t) => [...t, ""])
    setTaskReviewsByIndex((prev) => [...prev, { done: false, links: [] }])
  }
  function setTask(i: number, value: string) {
    setTasks((prev) => {
      const next = [...prev]
      next[i] = value
      return next
    })
  }
  function removeTask(i: number) {
    if (tasks.length <= 1) return
    setTasks((prev) => prev.filter((_, j) => j !== i))
    setTaskReviewsByIndex((prev) => prev.filter((_, j) => j !== i))
  }
  function togglePreviousMistake(id: string) {
    setPreviousMistakeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  function setTaskDone(i: number, done: boolean) {
    setTaskReviewsByIndex((prev) => {
      const next = [...prev]
      next[i] = { ...(next[i] ?? { done: false, links: [] }), done }
      return next
    })
  }
  function setTaskLinks(i: number, links: string[]) {
    setTaskReviewsByIndex((prev) => {
      const next = [...prev]
      next[i] = { ...(next[i] ?? { done: false, links: [] }), links }
      return next
    })
  }
  function addTaskLink(i: number) {
    const current = taskReviewsByIndex[i]?.links ?? []
    setTaskLinks(i, [...current, ""])
  }
  function setTaskLink(i: number, linkIdx: number, url: string) {
    const current = taskReviewsByIndex[i]?.links ?? []
    const next = [...current]
    next[linkIdx] = url
    setTaskLinks(i, next)
  }
  function removeTaskLink(i: number, linkIdx: number) {
    setTaskLinks(i, (taskReviewsByIndex[i]?.links ?? []).filter((_, j) => j !== linkIdx))
  }

  function addWhatIDidMore() {
    setWhatIDidMoreItems((prev) => [...prev, { label: "", links: [] }])
  }
  function setWhatIDidMoreLabel(idx: number, value: string) {
    setWhatIDidMoreItems((prev) => {
      const next = [...prev]
      next[idx] = { ...next[idx], label: value }
      return next
    })
  }
  function setWhatIDidMoreLink(idx: number, linkIdx: number, value: string) {
    setWhatIDidMoreItems((prev) => {
      const next = [...prev]
      const links = [...(next[idx].links ?? [])]
      links[linkIdx] = value
      next[idx] = { ...next[idx], links }
      return next
    })
  }
  function addWhatIDidMoreLink(idx: number) {
    setWhatIDidMoreItems((prev) => {
      const next = [...prev]
      next[idx] = { ...next[idx], links: [...(next[idx].links ?? []), ""] }
      return next
    })
  }
  function removeWhatIDidMoreLink(idx: number, linkIdx: number) {
    setWhatIDidMoreItems((prev) => {
      const next = [...prev]
      next[idx] = { ...next[idx], links: (next[idx].links ?? []).filter((_, j) => j !== linkIdx) }
      return next
    })
  }
  function removeWhatIDidMore(idx: number) {
    if (whatIDidMoreItems.length <= 1) return
    setWhatIDidMoreItems((prev) => prev.filter((_, j) => j !== idx))
  }

  function addMistakeItem() {
    setMistakeItems((prev) => [...prev, { description: "", fixed: false, reason: "", isNewThisWeek: true }])
  }
  function setMistakeItem(idx: number, field: keyof MistakeItemForm, value: string | boolean) {
    setMistakeItems((prev) => {
      const next = [...prev]
      next[idx] = { ...next[idx], [field]: value }
      return next
    })
  }
  function removeMistakeItem(idx: number) {
    setMistakeItems((prev) => prev.filter((_, j) => j !== idx))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!record) return
    setSaving(true)
    try {
      const patchRes = await fetch(`/api/records/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Week ${record.weekNumber}`,
          writtenDate: weekEndDate || undefined,
          weekEndDate: weekEndDate || undefined,
          tasks: tasks.map((t) => t.trim()).filter(Boolean),
          previousMistakeIds
        })
      })
      if (!patchRes.ok) {
        setSaving(false)
        return
      }
      const updatedRecord = await patchRes.json()
      const taskIds = (updatedRecord.tasks ?? []).map((t: Task) => t.id)
      const taskReviewsPayload = taskIds.map((taskId: string, i: number) => ({
        taskId,
        done: taskReviewsByIndex[i]?.done ?? false,
        links: (taskReviewsByIndex[i]?.links ?? []).filter((u: string) => u.trim())
      }))
      const reviewPayload = {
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
        taskReviews: taskReviewsPayload
      }
      const reviewRes = await fetch(`/api/records/${record.id}/review`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reviewPayload)
      })
      if (reviewRes.ok) router.push(`/dashboard/records/${record.id}`)
    } finally {
      setSaving(false)
    }
  }

  const previousWeekMistakeItems = mistakeItems.filter((m) => !m.isNewThisWeek)
  const newThisWeekMistakeItems = mistakeItems.filter((m) => m.isNewThisWeek)
  function indexOfMistakeItem(isNewThisWeek: boolean, displayIndex: number): number {
    const indices = mistakeItems
      .map((m, i) => (m.isNewThisWeek === isNewThisWeek ? i : -1))
      .filter((i) => i >= 0)
    return indices[displayIndex] ?? 0
  }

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
            Edit: {record.title}
          </h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <form onSubmit={submit} className="space-y-6">
          {/* Record basics (from new record form) */}
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-6 space-y-4">
            <h2 className="font-medium text-zinc-900 dark:text-zinc-100">Record</h2>
            <div>
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Title</p>
              <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Week {record.weekNumber}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Week end (Sunday)
              </label>
              <input
                type="date"
                value={weekEndDate}
                onChange={(e) => setWeekEndDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Tasks
                </label>
                <button
                  type="button"
                  onClick={addTask}
                  className="text-sm font-medium text-blue-600 hover:text-blue-700"
                >
                  + Add task
                </button>
              </div>
              <ul className="space-y-2">
                {tasks.map((task, i) => (
                  <li key={i} className="flex gap-2">
                    <input
                      type="text"
                      value={task}
                      onChange={(e) => setTask(i, e.target.value)}
                      className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => removeTask(i)}
                      className="rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-2 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Mistakes from previous work
              </label>
              {unfixedMistakes.length === 0 ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">No unfixed mistakes.</p>
              ) : (
                <ul className="space-y-2 rounded-lg border border-zinc-200 dark:border-zinc-700 p-3 bg-white dark:bg-zinc-800">
                  {unfixedMistakes.map((m) => (
                    <li key={m.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id={`pm-${m.id}`}
                        checked={previousMistakeIds.includes(m.id)}
                        onChange={() => togglePreviousMistake(m.id)}
                        className="rounded border-zinc-300"
                      />
                      <label htmlFor={`pm-${m.id}`} className="text-sm text-zinc-700 dark:text-zinc-300">
                        {m.description}
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Check result: tasks done + links */}
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-6 space-y-4">
            <h2 className="font-medium text-zinc-900 dark:text-zinc-100">Tasks — done or not</h2>
            {tasks.map((taskLabel, i) => (
              <div key={i} className="space-y-2">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id={`done-${i}`}
                    checked={taskReviewsByIndex[i]?.done ?? false}
                    onChange={(e) => setTaskDone(i, e.target.checked)}
                    className="rounded border-zinc-300"
                  />
                  <label htmlFor={`done-${i}`} className="text-zinc-700 dark:text-zinc-300">
                    {taskLabel || "(no label)"}
                  </label>
                </div>
                <div className="pl-6 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-zinc-500 dark:text-zinc-400">Links</span>
                    <button
                      type="button"
                      onClick={() => addTaskLink(i)}
                      className="text-sm font-medium text-blue-600 hover:text-blue-700"
                    >
                      + Add link
                    </button>
                  </div>
                  {(taskReviewsByIndex[i]?.links ?? []).map((url, linkIdx) => (
                    <div key={linkIdx} className="flex gap-2">
                      <input
                        type="url"
                        value={url}
                        onChange={(e) => setTaskLink(i, linkIdx, e.target.value)}
                        placeholder="https://..."
                        className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-3 py-1.5 text-sm text-zinc-900 dark:text-zinc-100"
                      />
                      <button
                        type="button"
                        onClick={() => removeTaskLink(i, linkIdx)}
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

          {/* Reason */}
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

          {/* What I did more */}
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-medium text-zinc-900 dark:text-zinc-100">What I did more</h2>
              <button
                type="button"
                onClick={addWhatIDidMore}
                className="text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                + Add
              </button>
            </div>
            <ul className="space-y-3">
              {whatIDidMoreItems.map((item, idx) => (
                <li key={idx} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => setWhatIDidMoreLabel(idx, e.target.value)}
                      placeholder="What I did more..."
                      className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => removeWhatIDidMore(idx)}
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
                        onClick={() => addWhatIDidMoreLink(idx)}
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
                          onChange={(e) => setWhatIDidMoreLink(idx, linkIdx, e.target.value)}
                          placeholder="https://..."
                          className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-1.5 text-sm text-zinc-900 dark:text-zinc-100"
                        />
                        <button
                          type="button"
                          onClick={() => removeWhatIDidMoreLink(idx, linkIdx)}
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

          {/* Mistakes */}
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-6 space-y-4">
            <h2 className="font-medium text-zinc-900 dark:text-zinc-100">Mistakes</h2>
            {previousWeekMistakeItems.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Mistakes from previous week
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
              {saving ? "Saving..." : "Save"}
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
