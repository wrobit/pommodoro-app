"use client"

import { PomodoroTimer } from "@/components/pomodoro-timer"
import { useEffect } from "react"

export default function Home() {
  useEffect(() => {
    document.title = "pommotime | focus"
  }, [])

  return (
    <main>
      <PomodoroTimer />
    </main>
  )
}
