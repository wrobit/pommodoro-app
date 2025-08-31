import { type NextRequest, NextResponse } from "next/server"

// In-memory storage for sessions (in production, use a database)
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

// Generate unique session code
function generateSessionCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  let result = ""
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

// Generate unique participant ID
function generateParticipantId(): string {
  return Math.random().toString(36).substring(2, 15)
}

// Clean up expired sessions (older than 2 hours)
function cleanupSessions() {
  const now = Date.now()
  const twoHours = 2 * 60 * 60 * 1000

  for (const [code, session] of sessions.entries()) {
    if (now - session.lastActivity > twoHours) {
      sessions.delete(code)
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const { action, sessionCode, participantId, timerState } = await request.json()

    cleanupSessions()

    switch (action) {
      case "create": {
        const code = generateSessionCode()
        const hostId = generateParticipantId()

        sessions.set(code, {
          id: code,
          hostId,
          participants: new Set([hostId]),
          timerState: {
            timeLeft: 25 * 60, // 25 minutes default
            initialTime: 25 * 60,
            isRunning: false,
            isBreak: false,
          },
          createdAt: Date.now(),
          lastActivity: Date.now(),
        })

        return NextResponse.json({
          success: true,
          sessionCode: code,
          participantId: hostId,
          isHost: true,
        })
      }

      case "join": {
        const session = sessions.get(sessionCode)
        if (!session) {
          return NextResponse.json({ success: false, error: "Session not found" })
        }

        const newParticipantId = generateParticipantId()
        session.participants.add(newParticipantId)
        session.lastActivity = Date.now()

        return NextResponse.json({
          success: true,
          participantId: newParticipantId,
          isHost: false,
          timerState: session.timerState,
        })
      }

      case "update": {
        const session = sessions.get(sessionCode)
        if (!session) {
          return NextResponse.json({ success: false, error: "Session not found" })
        }

        // Only host can update timer state
        if (participantId !== session.hostId) {
          return NextResponse.json({ success: false, error: "Only host can control timer" })
        }

        session.timerState = { ...session.timerState, ...timerState }
        session.lastActivity = Date.now()

        return NextResponse.json({ success: true })
      }

      case "leave": {
        const session = sessions.get(sessionCode)
        if (!session) {
          return NextResponse.json({ success: false, error: "Session not found" })
        }

        session.participants.delete(participantId)

        // If host leaves or no participants left, delete session
        if (participantId === session.hostId || session.participants.size === 0) {
          sessions.delete(sessionCode)
        }

        return NextResponse.json({ success: true })
      }

      default:
        return NextResponse.json({ success: false, error: "Invalid action" })
    }
  } catch (error) {
    console.error("Session API error:", error)
    return NextResponse.json({ success: false, error: "Internal server error" })
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const sessionCode = searchParams.get("code")

  if (!sessionCode) {
    return NextResponse.json({ success: false, error: "Session code required" })
  }

  const session = sessions.get(sessionCode)
  if (!session) {
    return NextResponse.json({ success: false, error: "Session not found" })
  }

  return NextResponse.json({
    success: true,
    session: {
      id: session.id,
      participantCount: session.participants.size,
      timerState: session.timerState,
    },
  })
}
