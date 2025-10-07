import { type NextRequest, NextResponse } from "next/server"
import { sessions } from "@/lib/sessions-store"

export async function GET(request: NextRequest, { params }: { params: { code: string } }) {
  const sessionCode = params.code
  const { searchParams } = new URL(request.url)
  const participantId = searchParams.get("participantId")

  if (!participantId) {
    return NextResponse.json({ success: false, error: "Participant ID required" }, { status: 400 })
  }

  const session = sessions.get(sessionCode)
  if (!session) {
    return NextResponse.json({ success: false, error: "Session not found" }, { status: 404 })
  }

  if (!session.participants.has(participantId)) {
    return NextResponse.json({ success: false, error: "Not a participant" }, { status: 403 })
  }

  // Calculate current time if timer is running
  let currentTimeLeft = session.timerState.timeLeft
  if (session.timerState.isRunning && session.timerState.startedAt) {
    const elapsed = Math.floor((Date.now() - session.timerState.startedAt) / 1000)
    currentTimeLeft = Math.max(0, session.timerState.timeLeft - elapsed)
  }

  return NextResponse.json({
    success: true,
    timerState: {
      ...session.timerState,
      timeLeft: currentTimeLeft,
    },
    participantCount: session.participants.size,
  })
}
