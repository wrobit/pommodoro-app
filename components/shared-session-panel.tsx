"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useSharedSession } from "@/contexts/shared-session-context"
import { Users, Copy, Check, Wifi, WifiOff, Crown } from "lucide-react"

export function SharedSessionPanel() {
  const { state, createSession, joinSession, leaveSession } = useSharedSession()
  const [joinCode, setJoinCode] = useState("")
  const [copied, setCopied] = useState(false)
  const [isJoining, setIsJoining] = useState(false)

  const handleCreateSession = async () => {
    await createSession()
  }

  const handleJoinSession = async () => {
    if (joinCode.trim()) {
      setIsJoining(true)
      await joinSession(joinCode.trim().toUpperCase())
      setIsJoining(false)
      setJoinCode("")
    }
  }

  const handleCopyCode = async () => {
    if (state.sessionCode) {
      try {
        await navigator.clipboard.writeText(state.sessionCode)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      } catch (error) {
        console.error("Failed to copy:", error)
      }
    }
  }

  const handleLeaveSession = async () => {
    await leaveSession()
  }

  // If not in a session, show create/join options
  if (!state.sessionCode) {
    return (
      <div className="space-y-4 p-4 border border-border rounded-lg bg-card/50">
        <div className="text-center space-y-2">
          <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Shared Session</div>
          <div className="text-xs text-muted-foreground">Start a session or join with a code</div>
        </div>

        <div className="space-y-3">
          <Button onClick={handleCreateSession} className="w-full" size="sm">
            <Users className="mr-2 h-4 w-4" />
            Start Shared Session
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">or</span>
            </div>
          </div>

          <div className="flex space-x-2">
            <Input
              placeholder="Enter code"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              className="text-center font-mono text-sm"
              maxLength={8}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleJoinSession()
                }
              }}
            />
            <Button onClick={handleJoinSession} variant="outline" size="sm" disabled={!joinCode.trim() || isJoining}>
              {isJoining ? "..." : "Join"}
            </Button>
          </div>
        </div>

        {state.error && (
          <div className="text-xs text-red-500 text-center p-2 bg-red-500/10 rounded border border-red-500/20">
            {state.error}
          </div>
        )}
      </div>
    )
  }

  // If in a session, show session info
  return (
    <div className="space-y-4 p-4 border border-border rounded-lg bg-card/50">
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center space-x-2">
          <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Shared Session</div>
          {state.isConnected ? (
            <Wifi className="h-3 w-3 text-green-500" />
          ) : (
            <WifiOff className="h-3 w-3 text-red-500" />
          )}
        </div>

        <div className="flex items-center justify-center space-x-2">
          <div className="text-lg font-mono font-bold tracking-wider">{state.sessionCode}</div>
          <Button onClick={handleCopyCode} variant="ghost" size="sm" className="h-6 w-6 p-0">
            {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-center space-x-4 text-xs text-muted-foreground">
        <div className="flex items-center space-x-1">
          <Users className="h-3 w-3" />
          <span>
            {state.participantCount} participant{state.participantCount !== 1 ? "s" : ""}
          </span>
        </div>

        {state.isHost && (
          <div className="flex items-center space-x-1">
            <Crown className="h-3 w-3 text-yellow-500" />
            <span>Host</span>
          </div>
        )}
      </div>

      <div className="flex justify-center">
        <Button onClick={handleLeaveSession} variant="outline" size="sm" className="text-xs bg-transparent">
          Leave Session
        </Button>
      </div>

      {state.error && (
        <div className="text-xs text-red-500 text-center p-2 bg-red-500/10 rounded border border-red-500/20">
          {state.error}
        </div>
      )}

      {!state.isHost && (
        <div className="text-xs text-muted-foreground text-center p-2 bg-muted/20 rounded">
          Timer is controlled by the session host
        </div>
      )}
    </div>
  )
}
