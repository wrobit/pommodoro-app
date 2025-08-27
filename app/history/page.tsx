"use client"

import { useEffect, useState } from "react"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface HistoryEntry {
  id: string
  type: "focus" | "break"
  duration: number
  completedAt: string
  date: string
}

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryEntry[]>([])

  useEffect(() => {
    document.title = "pommotime | history"

    const savedHistory = localStorage.getItem("pomodoro-history")
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory))
    }
  }, [])

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    return `${mins}m`
  }

  const clearHistory = () => {
    localStorage.removeItem("pomodoro-history")
    setHistory([])
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-mono">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
            </Link>
            <h1 className="text-2xl font-semibold">Session History</h1>
          </div>
          {history.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearHistory}>
              Clear History
            </Button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p>No sessions completed yet.</p>
            <p className="text-sm mt-2">Complete your first Pomodoro session to see it here.</p>
          </div>
        ) : (
          <div className="border border-border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr className="border-b border-border">
                  <th className="text-left p-4 font-medium">Type</th>
                  <th className="text-left p-4 font-medium">Duration</th>
                  <th className="text-left p-4 font-medium">Date</th>
                  <th className="text-left p-4 font-medium">Time</th>
                </tr>
              </thead>
              <tbody>
                {history.map((entry, index) => (
                  <tr
                    key={entry.id}
                    className={`border-b border-border last:border-b-0 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}
                  >
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          entry.type === "focus"
                            ? "bg-foreground/10 text-foreground"
                            : "bg-muted-foreground/20 text-muted-foreground"
                        }`}
                      >
                        {entry.type === "focus" ? "Focus" : "Break"}
                      </span>
                    </td>
                    <td className="p-4 font-medium">{formatDuration(entry.duration)}</td>
                    <td className="p-4 text-muted-foreground">{entry.date}</td>
                    <td className="p-4 text-muted-foreground">{entry.completedAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
