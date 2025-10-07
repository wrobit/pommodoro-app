// Shared session storage for API routes
export interface SessionData {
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

// In-memory storage for sessions (in production, use a database)
export const sessions = new Map<string, SessionData>()

// Generate unique session code
export function generateSessionCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  let result = ""
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

// Generate unique participant ID
export function generateParticipantId(): string {
  return Math.random().toString(36).substring(2, 15)
}

// Clean up expired sessions (older than 2 hours)
export function cleanupSessions() {
  const now = Date.now()
  const twoHours = 2 * 60 * 60 * 1000

  for (const [code, session] of sessions.entries()) {
    if (now - session.lastActivity > twoHours) {
      sessions.delete(code)
    }
  }
}
