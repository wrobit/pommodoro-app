export interface SessionHistory {
  id: string
  type: "focus" | "break"
  duration: number
  completedAt: string
  sessionCode?: string
  isShared?: boolean
}

export function generateSessionId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
}

export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes.toString().padStart(2, "0")}:${remainingSeconds.toString().padStart(2, "0")}`
}

export function saveSessionToHistory(session: Omit<SessionHistory, "id" | "completedAt">) {
  try {
    const history = JSON.parse(localStorage.getItem("pomodoro-history") || "[]") as SessionHistory[]

    const newSession: SessionHistory = {
      ...session,
      id: generateSessionId(),
      completedAt: new Date().toISOString(),
    }

    history.unshift(newSession)

    // Keep only last 100 sessions
    if (history.length > 100) {
      history.splice(100)
    }

    localStorage.setItem("pomodoro-history", JSON.stringify(history))
  } catch (error) {
    console.error("Error saving session to history:", error)
  }
}

export function getSessionHistory(): SessionHistory[] {
  try {
    return JSON.parse(localStorage.getItem("pomodoro-history") || "[]") as SessionHistory[]
  } catch (error) {
    console.error("Error reading session history:", error)
    return []
  }
}

export function clearSessionHistory() {
  try {
    localStorage.removeItem("pomodoro-history")
  } catch (error) {
    console.error("Error clearing session history:", error)
  }
}
