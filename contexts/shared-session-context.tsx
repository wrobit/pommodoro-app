"use client"

import type React from "react"
import { createContext, useContext, useReducer, useEffect, useRef } from "react"

interface TimerState {
  timeLeft: number
  initialTime: number
  isRunning: boolean
  isBreak: boolean
  startedAt?: number
}

interface SharedSessionState {
  sessionCode: string | null
  participantId: string | null
  isHost: boolean
  isConnected: boolean
  participantCount: number
  timerState: TimerState
  error: string | null
}

type SharedSessionAction =
  | { type: "SET_SESSION"; payload: { sessionCode: string; participantId: string; isHost: boolean } }
  | { type: "SET_CONNECTED"; payload: boolean }
  | { type: "UPDATE_TIMER"; payload: Partial<TimerState> }
  | { type: "SET_PARTICIPANT_COUNT"; payload: number }
  | { type: "SET_ERROR"; payload: string | null }
  | { type: "LEAVE_SESSION" }

const initialState: SharedSessionState = {
  sessionCode: null,
  participantId: null,
  isHost: false,
  isConnected: false,
  participantCount: 0,
  timerState: {
    timeLeft: 25 * 60,
    initialTime: 25 * 60,
    isRunning: false,
    isBreak: false,
  },
  error: null,
}

function sharedSessionReducer(state: SharedSessionState, action: SharedSessionAction): SharedSessionState {
  switch (action.type) {
    case "SET_SESSION":
      return {
        ...state,
        sessionCode: action.payload.sessionCode,
        participantId: action.payload.participantId,
        isHost: action.payload.isHost,
        error: null,
      }
    case "SET_CONNECTED":
      return { ...state, isConnected: action.payload }
    case "UPDATE_TIMER":
      return {
        ...state,
        timerState: { ...state.timerState, ...action.payload },
      }
    case "SET_PARTICIPANT_COUNT":
      return { ...state, participantCount: action.payload }
    case "SET_ERROR":
      return { ...state, error: action.payload }
    case "LEAVE_SESSION":
      return { ...initialState }
    default:
      return state
  }
}

interface SharedSessionContextType {
  state: SharedSessionState
  createSession: () => Promise<void>
  joinSession: (code: string) => Promise<void>
  leaveSession: () => Promise<void>
  updateTimer: (timerState: Partial<TimerState>) => Promise<void>
}

const SharedSessionContext = createContext<SharedSessionContextType | null>(null)

export function SharedSessionProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(sharedSessionReducer, initialState)
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (state.sessionCode && state.participantId && !pollingIntervalRef.current) {
      dispatch({ type: "SET_CONNECTED", payload: true })
      dispatch({ type: "SET_ERROR", payload: null })

      const pollSessionState = async () => {
        try {
          const response = await fetch(`/api/sessions/${state.sessionCode}/state?participantId=${state.participantId}`)

          if (!response.ok) {
            throw new Error("Failed to fetch session state")
          }

          const data = await response.json()
          if (data.success) {
            dispatch({ type: "UPDATE_TIMER", payload: data.timerState })
            dispatch({ type: "SET_PARTICIPANT_COUNT", payload: data.participantCount })
            dispatch({ type: "SET_CONNECTED", payload: true })
            dispatch({ type: "SET_ERROR", payload: null })
          } else {
            throw new Error(data.error || "Failed to fetch session state")
          }
        } catch (error) {
          console.error("[v0] Polling error:", error)
          dispatch({ type: "SET_CONNECTED", payload: false })
          dispatch({ type: "SET_ERROR", payload: "Connection lost. Retrying..." })
        }
      }

      pollSessionState()

      pollingIntervalRef.current = setInterval(pollSessionState, 1000)
    }

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current)
        pollingIntervalRef.current = null
      }
    }
  }, [state.sessionCode, state.participantId])

  const createSession = async () => {
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create" }),
      })

      const data = await response.json()
      if (data.success) {
        dispatch({
          type: "SET_SESSION",
          payload: {
            sessionCode: data.sessionCode,
            participantId: data.participantId,
            isHost: data.isHost,
          },
        })
      } else {
        dispatch({ type: "SET_ERROR", payload: data.error })
      }
    } catch (error) {
      dispatch({ type: "SET_ERROR", payload: "Failed to create session" })
    }
  }

  const joinSession = async (code: string) => {
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "join", sessionCode: code }),
      })

      const data = await response.json()
      if (data.success) {
        dispatch({
          type: "SET_SESSION",
          payload: {
            sessionCode: code,
            participantId: data.participantId,
            isHost: data.isHost,
          },
        })
        dispatch({ type: "UPDATE_TIMER", payload: data.timerState })
      } else {
        dispatch({ type: "SET_ERROR", payload: data.error })
      }
    } catch (error) {
      dispatch({ type: "SET_ERROR", payload: "Failed to join session" })
    }
  }

  const leaveSession = async () => {
    if (state.sessionCode && state.participantId) {
      try {
        await fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "leave",
            sessionCode: state.sessionCode,
            participantId: state.participantId,
          }),
        })
      } catch (error) {
        console.error("Error leaving session:", error)
      }
    }

    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
      pollingIntervalRef.current = null
    }

    dispatch({ type: "LEAVE_SESSION" })
  }

  const updateTimer = async (timerState: Partial<TimerState>) => {
    if (!state.isHost || !state.sessionCode || !state.participantId) {
      return
    }

    try {
      await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update",
          sessionCode: state.sessionCode,
          participantId: state.participantId,
          timerState,
        }),
      })
    } catch (error) {
      dispatch({ type: "SET_ERROR", payload: "Failed to update timer" })
    }
  }

  return (
    <SharedSessionContext.Provider
      value={{
        state,
        createSession,
        joinSession,
        leaveSession,
        updateTimer,
      }}
    >
      {children}
    </SharedSessionContext.Provider>
  )
}

export function useSharedSession() {
  const context = useContext(SharedSessionContext)
  if (!context) {
    throw new Error("useSharedSession must be used within a SharedSessionProvider")
  }
  return context
}
