"use client"

import { useState, useEffect } from "react"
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
  review?: unknown
}

export default function DashboardPage() {
  const [records, setRecords] = useState<Record[]>([])
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    const res = await fetch(`/api/records?q=${encodeURIComponent(search)}`)
    const data = await res.json()
    setRecords(data)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [search])

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="border-b border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            Weekly Review
          </h1>
          <nav className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Dashboard
            </Link>
            <Link
              href="/mistakes"
              className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300"
            >
              Mistakes
            </Link>
            <Link
              href="/projects"
              className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300"
            >
              Projects
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <input
            type="search"
            placeholder="Search records..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-4 py-2 text-zinc-900 dark:text-zinc-100 placeholder-zinc-500"
          />
          <Link
            href="/dashboard/new"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 text-white px-5 py-2 font-medium hover:bg-blue-700"
          >
            New record note
          </Link>
        </div>

        {loading ? (
          <p className="text-zinc-500 dark:text-zinc-400">Loading...</p>
        ) : records.length === 0 ? (
          <p className="text-zinc-500 dark:text-zinc-400">
            No records yet. Create one with &quot;New record note&quot;.
          </p>
        ) : (
          <ul className="space-y-3">
            {records.map((rec) => (
              <li
                key={rec.id}
                className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{rec.title}</p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Week end: {rec.weekEndDate.slice(0, 10)} · {rec.tasks.length} task
                    {rec.tasks.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/dashboard/records/${rec.id}`}
                    className="rounded border border-zinc-300 dark:border-zinc-600 px-3 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                  >
                    View
                  </Link>
                  <Link
                    href={`/dashboard/records/${rec.id}/check`}
                    className="rounded border border-zinc-300 dark:border-zinc-600 px-3 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                  >
                    Check
                  </Link>
                  <Link
                    href={`/dashboard/records/${rec.id}/edit`}
                    className="rounded border border-zinc-300 dark:border-zinc-600 px-3 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                  >
                    Edit
                  </Link>
                  <DeleteButton recordId={rec.id} recordTitle={rec.title} onDeleted={load} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}

function DeleteButton({
  recordId,
  recordTitle,
  onDeleted
}: {
  recordId: string
  recordTitle: string
  onDeleted: () => void
}) {
  const [confirming, setConfirming] = useState(false)

  async function handleDelete() {
    if (!confirm(`Delete "${recordTitle}"? This cannot be undone.`)) return
    await fetch(`/api/records/${recordId}`, { method: "DELETE" })
    setConfirming(false)
    onDeleted()
  }

  if (confirming) {
    return (
      <button
        type="button"
        onClick={handleDelete}
        className="rounded border border-red-600 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
      >
        Confirm delete
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="rounded border border-zinc-300 dark:border-zinc-600 px-3 py-1.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950"
    >
      Delete
    </button>
  )
}
