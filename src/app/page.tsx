import Link from "next/link"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900 flex flex-col items-center justify-center px-4">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
        Weekly Review
      </h1>
      <p className="text-zinc-600 dark:text-zinc-400 mb-8 text-center">
        Personal weekly review: records, mistakes, projects.
      </p>
      <Link
        href="/dashboard"
        className="rounded-lg bg-blue-600 text-white px-6 py-3 font-medium hover:bg-blue-700"
      >
        Go to Dashboard
      </Link>
    </div>
  )
}
