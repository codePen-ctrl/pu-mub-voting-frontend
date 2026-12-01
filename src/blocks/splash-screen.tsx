import React, { useEffect } from "react"
import { Sparkles, Vote } from "lucide-react"
import { ThinkingOrb } from "thinking-orbs"

export const SplashScreen = React.memo(() => {
    useEffect(() => {
    document.documentElement.classList.add("splash-active")

    return () => {
      document.documentElement.classList.remove("splash-active")
    }
  }, [])

  return (
    <main className="splash-screen relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-6 text-foreground *:select-none">
      {/* Animated background glow */}
      <div className="splash-orb splash-orb-one" />
      <div className="splash-orb splash-orb-two" />

      {/* Main branding */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="splash-logo relative flex size-24 items-center justify-center rounded-[30px] border border-border bg-card shadow-2xl backdrop-blur-xl">
          <div className="absolute inset-2 rounded-[22px] border border-primary/20" />

          <Vote
            className="size-12 text-primary"
            strokeWidth={1.5}
          />

          <Sparkles className="absolute top-3 right-3 size-4 text-sparkles" />
        </div>

        <h1 className="splash-title mt-7 text-4xl font-bold tracking-tight sm:text-5xl">
          Campus
          <span className="text-primary">Vote</span>
        </h1>

        <p className="splash-subtitle mt-3 max-w-xs text-sm leading-6 text-muted-foreground sm:text-base">
          Every voice matters.
          <br />
          Every vote shapes the future.
        </p>

        {/* Loading indicator */}
        <div className="splash-subtitle my-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-foreground shadow-sm backdrop-blur-xl">
          <ThinkingOrb state="composing" size={20} dots={0.75}/>
          Loading...
        </div>

        <p className="mt-3 text-[10px] font-medium tracking-[0.25em] text-muted-foreground uppercase">
          Student Election Platform
        </p>
      </div>

      {/* Footer */}
      <div className="absolute right-6 bottom-6 left-6 text-center text-[11px] text-muted-foreground">
        A better way to make your voice heard.
      </div>
    </main>
  )
})