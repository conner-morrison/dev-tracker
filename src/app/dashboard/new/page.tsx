"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"

type Mistake = { id: string; description: string; fixed: boolean }

export default function NewRecordPage() {
  const router = useRouter()
  const [weekEndDate, setWeekEndDate] = useState("")
  const [writtenDate, setWrittenDate] = useState("")
  const [title, setTitle] = useState("")
  const [tasks, setTasks] = useState<string[]>([""])
  const [previousMistakeIds, setPreviousMistakeIds] = useState<string[]>([])
  const [unfixedMistakes, setUnfixedMistakes] = useState<Mistake[]>([])
  const [saving, setSaving] = useState(false)
  const [weekLabel, setWeekLabel] = useState<{ weekNumber: number; weekEndDate: string } | null>(null)

  useEffect(() => {
    fetch("/api/mistakes?unfixed=true")
      .then((r) => r.json())
      .then(setUnfixedMistakes)
  }, [])

  useEffect(() => {
    const date = weekEndDate || writtenDate || new Date().toISOString().slice(0, 10)
    fetch(`/api/week-number?date=${date}`)
      .then((r) => r.json())
      .then((d) => setWeekLabel({ weekNumber: d.weekNumber, weekEndDate: d.weekEndDate || "" }))
  }, [weekEndDate, writtenDate])

  useEffect(() => {
    if (weekLabel?.weekEndDate && !weekEndDate) setWeekEndDate(weekLabel.weekEndDate)
  }, [weekLabel?.weekEndDate])

  const defaultTitle =
    weekLabel && (weekEndDate || weekLabel.weekEndDate)
      ? `${weekEndDate || weekLabel.weekEndDate} — Week ${weekLabel.weekNumber}`
      : ""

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
    setSaving(true)
    const payload = {
      title: title.trim() || defaultTitle,
      writtenDate: writtenDate || new Date().toISOString().slice(0, 10),
      weekEndDate: weekEndDate || weekLabel?.weekEndDate || getDefaultSunday(),
      tasks: tasks.map((t) => t.trim()).filter(Boolean),
      previousMistakeIds
    }
    const res = await fetch("/api/records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
    if (!res.ok) {
      setSaving(false)
      return
    }
    const record = await res.json()
    router.push(`/dashboard/records/${record.id}`)
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="border-b border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link
            href="/dashboard"
            className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300"
          >
            ← Dashboard
          </Link>
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            New record note
          </h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <form onSubmit={submit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Title (from week end date + week number)
            </label>
            <input
              type="text"
              value={title || defaultTitle}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={defaultTitle || "e.g. 2025-03-09 — Week 5"}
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
                Tasks scheduled this week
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
                    placeholder="Task description"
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
              Mistakes from previous work (unfixed from last week)
            </label>
            {unfixedMistakes.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                No unfixed mistakes. Add some on the Mistakes page.
              </p>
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

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 text-white px-5 py-2 font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Create record"}
            </button>
            <Link
              href="/dashboard"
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

function getDefaultSunday() {
  const d = new Date()
  const day = d.getDay()
  const diff = d.getDate() - day
  d.setDate(diff)
  return d.toISOString().slice(0, 10)
}
