"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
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
}

export default function EditRecordPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const router = useRouter()
  const [record, setRecord] = useState<Record | null>(null)
  const [loading, setLoading] = useState(true)
  const [resolvedId, setResolvedId] = useState<string | null>(null)

  const [title, setTitle] = useState("")
  const [writtenDate, setWrittenDate] = useState("")
  const [weekEndDate, setWeekEndDate] = useState("")
  const [tasks, setTasks] = useState<string[]>([])
  const [previousMistakeIds, setPreviousMistakeIds] = useState<string[]>([])
  const [unfixedMistakes, setUnfixedMistakes] = useState<Mistake[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    params.then((p) => setResolvedId(p.id))
  }, [params])

  useEffect(() => {
    if (!resolvedId) return
    Promise.all([
      fetch(`/api/records/${resolvedId}`).then((r) => r.json()),
      fetch("/api/mistakes?unfixed=true").then((r) => r.json())
    ]).then(([rec, mistakes]) => {
      if (rec.error) {
        setRecord(null)
        return
      }
      setRecord(rec)
      setTitle(rec.title)
      setWrittenDate(rec.writtenDate?.slice(0, 10) ?? "")
      setWeekEndDate(rec.weekEndDate?.slice(0, 10) ?? "")
      setTasks(rec.tasks?.length ? rec.tasks.map((t: Task) => t.label) : [""])
      setPreviousMistakeIds(rec.previousMistakes?.map((pm: PreviousMistake) => pm.mistakeId) ?? [])
      setUnfixedMistakes(mistakes)
    })
    .finally(() => setLoading(false))
  }, [resolvedId])

  function addTask() {
    setTasks((t) => [...t, ""])
  }

  function setTask(i: number, value: string) {
    setTasks((t) => {
      const next = [...t]
      next[i] = value
      return next
    })
  }

  function removeTask(i: number) {
    if (tasks.length <= 1) return
    setTasks((t) => t.filter((_, j) => j !== i))
  }

  function togglePreviousMistake(id: string) {
    setPreviousMistakeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!record) return
    setSaving(true)
    await fetch(`/api/records/${record.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim(),
        writtenDate: writtenDate || undefined,
        weekEndDate: weekEndDate || undefined,
        tasks: tasks.map((t) => t.trim()).filter(Boolean),
        previousMistakeIds
      })
    })
    setSaving(false)
    router.push(`/dashboard/records/${record.id}`)
  }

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
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Written date
            </label>
            <input
              type="date"
              value={writtenDate}
              onChange={(e) => setWrittenDate(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100"
            />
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
