import { useEffect } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Home,
  Search,
  Sparkles,
  Vote,
} from "lucide-react"

export default function NotFoundPage() {
  const navigate = useNavigate()

  useEffect(() => {
    document.title = "404 — Page Not Found | CampusVote"
  }, [])

  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-6 py-6 text-foreground">
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="not-found-orb not-found-orb-one" />
        <div className="not-found-orb not-found-orb-two" />

        <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[28px_28px] opacity-40" />
      </div>

      {/* Main content */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        {/* Logo */}
        <Link
          to="/"
          aria-label="CampusVote home"
          className="group mb-5 inline-flex items-center gap-2.5 rounded-full border border-border bg-card/70 px-3 py-2 shadow-sm backdrop-blur-xl transition hover:border-primary/40 hover:bg-accent"
        >
          <div className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Vote className="size-4" />
          </div>

          <span className="text-sm font-bold tracking-tight">
            Campus<span className="text-primary">Vote</span>
          </span>

          <Sparkles className="ml-1 size-3.5 text-primary transition-transform group-hover:rotate-12" />
        </Link>

        {/* 404 illustration */}
        <div className="relative mb-4 select-none">
          <div className="absolute inset-0 scale-75 rounded-full bg-primary/10 blur-3xl" />

          <div className="relative flex items-center justify-center">
            <span className="not-found-number text-center text-[clamp(5rem,20vw,10rem)] leading-none font-black tracking-[-0.09em] text-primary/15 dark:text-primary/40">
              404
            </span>

            <div className="absolute flex size-24 items-center justify-center rounded-[2rem] bg-transparent sm:size-28">
              <Compass
                className="ml-2 size-6 text-primary sm:ml-3.5 sm:size-10"
                strokeWidth={1.3}
              />
              <span className="absolute -top-1 -right-1 flex size-7 items-center justify-center rounded-full border border-border bg-background">
                <Search className="size-3.5 text-muted-foreground" />
              </span>
            </div>

            <Sparkles className="absolute top-5 -right-4 size-6 animate-pulse text-primary" />
            <Sparkles className="absolute bottom-5 -left-5 size-4 animate-pulse text-muted-foreground [animation-delay:500ms]" />
          </div>
        </div>

        {/* Message */}
        <div className="not-found-content">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-primary" />
            ERROR 404 · PAGE NOT FOUND
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
            Looks like you're
            <br />
            <span className="text-primary">off the ballot.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-muted-foreground sm:text-base">
            We couldn't find the page you're looking for. It may have been
            moved, removed, or the link might be incorrect.
          </p>
        </div>

        {/* Actions */}
        <div className="mt-9 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-semibold transition hover:bg-accent active:scale-[0.98]"
          >
            <ArrowLeft className="size-4" />
            Go Back
          </button>

          <Link
            to="/"
            className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:opacity-90 active:scale-[0.98]"
          >
            <Home className="size-4" />
            Back to Home
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Footer */}
        <div className="mt-14 flex items-center gap-2 text-xs text-muted-foreground">
          <span>Lost your way?</span>
          <Link to="/" className="font-semibold text-primary hover:underline">
            Let's get you back
          </Link>
        </div>
      </div>
    </main>
  )
}
