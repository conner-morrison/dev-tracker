import Link from "next/link"

export default function ProjectsPage() {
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
            Projects
          </h1>
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 py-12 text-center text-zinc-500 dark:text-zinc-400">
        Projects page — coming later.
      </main>
    </div>
  )
}
