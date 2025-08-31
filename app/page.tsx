"use client"

import { PomodoroTimer } from "@/components/pomodoro-timer"
import { SharedSessionPanel } from "@/components/shared-session-panel"
import { useEffect } from "react"

export default function Home() {
  useEffect(() => {
    document.title = "pommotime | focus"
  }, [])

  return (
    <main className="container mx-auto max-w-2xl">
      <div className="grid gap-8 p-4">
        <SharedSessionPanel />
        <PomodoroTimer />
      </div>
    </main>
  )
}
