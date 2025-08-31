import type { NextRequest } from "next/server"

// Reference to the same sessions storage
const sessions = new Map<
  string,
  {
    id: string
    hostId: string
    participants: Set<string>
    timerState: {
      timeLeft: number
      initialTime: number
      isRunning: boolean
      isBreak: boolean
      startedAt?: number
    }
    createdAt: number
    lastActivity: number
  }
>()

export async function GET(request: NextRequest, { params }: { params: { code: string } }) {
  const sessionCode = params.code
  const { searchParams } = new URL(request.url)
  const participantId = searchParams.get("participantId")

  if (!participantId) {
    return new Response("Participant ID required", { status: 400 })
  }

  const session = sessions.get(sessionCode)
  if (!session) {
    return new Response("Session not found", { status: 404 })
  }

  if (!session.participants.has(participantId)) {
    return new Response("Not a participant", { status: 403 })
  }

  // Set up Server-Sent Events
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    start(controller) {
      // Send initial state
      const data = JSON.stringify({
        type: "timer-update",
        timerState: session.timerState,
        participantCount: session.participants.size,
      })
      controller.enqueue(encoder.encode(`data: ${data}\n\n`))

      // Set up interval to send updates
      const interval = setInterval(() => {
        const currentSession = sessions.get(sessionCode)
        if (!currentSession || !currentSession.participants.has(participantId)) {
          controller.close()
          clearInterval(interval)
          return
        }

        // Calculate current time if timer is running
        let currentTimeLeft = currentSession.timerState.timeLeft
        if (currentSession.timerState.isRunning && currentSession.timerState.startedAt) {
          const elapsed = Math.floor((Date.now() - currentSession.timerState.startedAt) / 1000)
          currentTimeLeft = Math.max(0, currentSession.timerState.timeLeft - elapsed)
        }

        const updateData = JSON.stringify({
          type: "timer-update",
          timerState: {
            ...currentSession.timerState,
            timeLeft: currentTimeLeft,
          },
          participantCount: currentSession.participants.size,
        })

        try {
          controller.enqueue(encoder.encode(`data: ${updateData}\n\n`))
        } catch (error) {
          clearInterval(interval)
          controller.close()
        }
      }, 1000) // Update every second

      // Clean up on close
      request.signal.addEventListener("abort", () => {
        clearInterval(interval)
        controller.close()
      })
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  })
}
