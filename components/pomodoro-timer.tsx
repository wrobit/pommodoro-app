"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Play, Pause, RotateCcw, Coffee } from "lucide-react"
import { useSharedSession } from "@/contexts/shared-session-context"

const PRESET_TIMES = [5, 15, 30, 60] // in minutes

interface ConfettiParticle {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  opacity: number
}

interface HistoryEntry {
  id: string
  type: "focus" | "break"
  duration: number
  completedAt: string
  date: string
}

const saveToHistory = (type: "focus" | "break", duration: number) => {
  const now = new Date()
  const entry: HistoryEntry = {
    id: `${Date.now()}-${Math.random()}`,
    type,
    duration,
    completedAt: now.toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
    }),
    date: now.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }),
  }

  const existingHistory = localStorage.getItem("pomodoro-history")
  const history: HistoryEntry[] = existingHistory ? JSON.parse(existingHistory) : []
  history.unshift(entry) // Add to beginning of array

  // Keep only last 100 entries
  if (history.length > 100) {
    history.splice(100)
  }

  localStorage.setItem("pomodoro-history", JSON.stringify(history))
}

function Confetti({ show }: { show: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const particlesRef = useRef<ConfettiParticle[]>([])
  const animationRef = useRef<number>()

  useEffect(() => {
    if (!show) return

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Set canvas size
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    // Create particles
    const particles: ConfettiParticle[] = []
    for (let i = 0; i < 50; i++) {
      particles.push({
        id: i,
        x: Math.random() * canvas.width,
        y: -10,
        vx: (Math.random() - 0.5) * 4,
        vy: Math.random() * 3 + 2,
        life: 0,
        maxLife: 120 + Math.random() * 60,
        size: Math.random() * 4 + 2,
        opacity: 1,
      })
    }
    particlesRef.current = particles

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      particlesRef.current = particlesRef.current.filter((particle) => {
        particle.x += particle.vx
        particle.y += particle.vy
        particle.life++
        particle.opacity = Math.max(0, 1 - particle.life / particle.maxLife)

        // Monochromatic holo colors - whites, grays, subtle iridescence
        const hue = (particle.id * 30 + particle.life * 2) % 60 // Subtle color shift
        const saturation = 20 // Low saturation for monochromatic feel
        const lightness = 85 + Math.sin(particle.life * 0.1) * 10 // Subtle brightness variation

        ctx.save()
        ctx.globalAlpha = particle.opacity
        ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`
        ctx.beginPath()
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()

        return particle.life < particle.maxLife && particle.y < canvas.height + 10
      })

      if (particlesRef.current.length > 0) {
        animationRef.current = requestAnimationFrame(animate)
      }
    }

    animate()

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [show])

  if (!show) return null

  return (
    <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-50" style={{ background: "transparent" }} />
  )
}

export function PomodoroTimer() {
  const { state: sessionState, updateTimer } = useSharedSession()
  const isInSharedSession = sessionState.sessionCode !== null
  const isHost = sessionState.isHost

  const [timeLeft, setTimeLeft] = useState(25 * 60)
  const [initialTime, setInitialTime] = useState(25 * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [isBreak, setIsBreak] = useState(false)
  const [customTime, setCustomTime] = useState("")
  const audioRef = useRef<HTMLAudioElement>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    if (isInSharedSession && !isHost) {
      // Participants receive timer updates from host
      setTimeLeft(sessionState.timerState.timeLeft)
      setInitialTime(sessionState.timerState.initialTime)
      setIsRunning(sessionState.timerState.isRunning)
      setIsBreak(sessionState.timerState.isBreak)
    }
  }, [isInSharedSession, isHost, sessionState.timerState])

  useEffect(() => {
    if (isInSharedSession && isHost) {
      updateTimer({
        timeLeft,
        initialTime,
        isRunning,
        isBreak,
        startedAt: isRunning ? Date.now() : undefined,
      })
    }
  }, [isInSharedSession, isHost, timeLeft, initialTime, isRunning, isBreak, updateTimer])

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null

    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((time) => time - 1)
      }, 1000)
    } else if (timeLeft === 0) {
      setIsRunning(false)
      setShowConfetti(true)
      setTimeout(() => setShowConfetti(false), 3000)

      saveToHistory(isBreak ? "break" : "focus", initialTime)

      if (audioRef.current) {
        audioRef.current.play().catch(console.error)
      }

      if (isBreak) {
        const workTime = 25 * 60
        setTimeLeft(workTime)
        setInitialTime(workTime)
        setIsBreak(false)
      } else {
        const breakTime = 5 * 60
        setTimeLeft(breakTime)
        setInitialTime(breakTime)
        setIsBreak(true)
      }
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isRunning, timeLeft, isBreak, initialTime])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const progressPercentage = ((initialTime - timeLeft) / initialTime) * 100

  const handleStart = () => {
    if (isInSharedSession && !isHost) return
    setIsRunning(!isRunning)
  }

  const handleReset = () => {
    if (isInSharedSession && !isHost) return
    setIsRunning(false)
    const resetTime = isBreak ? 5 * 60 : 25 * 60
    setTimeLeft(resetTime)
    setInitialTime(resetTime)
  }

  const handlePresetTime = (minutes: number) => {
    if (isInSharedSession && !isHost) return
    setIsRunning(false)
    const timeInSeconds = minutes * 60
    setTimeLeft(timeInSeconds)
    setInitialTime(timeInSeconds)
    setIsBreak(false)
  }

  const handleCustomTime = () => {
    const minutes = Number.parseInt(customTime)
    if (minutes > 0) {
      if (isInSharedSession && !isHost) return
      setIsRunning(false)
      const timeInSeconds = minutes * 60
      setTimeLeft(timeInSeconds)
      setInitialTime(timeInSeconds)
      setIsBreak(false)
      setCustomTime("")
    }
  }

  const handleBreak = () => {
    if (isInSharedSession && !isHost) return
    setIsRunning(false)
    const breakTime = 5 * 60
    setTimeLeft(breakTime)
    setInitialTime(breakTime)
    setIsBreak(true)
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 space-y-8">
      <Confetti show={showConfetti} />

      <audio ref={audioRef} preload="auto">
        <source
          src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIGGS57OihUBELTKXh8bllHAU2jdXvzn0pBSh+zPDajzsKElyx6OyrWBQLSKHf8sFuIwUugdDx2Ik2CBdju+zooVARC0yl4fG5ZRwFN43V7859KQUnfszw2o87ChJcsejtq1gVC0ih3/LBbiMFL4HQ8diJNggXY7vs6KFQEQtMpeHxuWUcBTeN1e/OfSkFJ37M8NqPOwsSXLHo7atYFQtIod/ywW4jBS+B0PHYiTYIF2O77OihUBELTKXh8bllHAU3jdXvzn0pBSd+zPDajzsKElyx6O2rWBULSKHf8sFuIwUvgdDx2Ik2CBdju+zooVARC0yl4fG5ZRwFN43V7859KQUnfszw2o87ChJcsejtq1gVC0ih3/LBbiMFL4HQ8diJNggXY7vs6KFQEQtMpeHxuWUcBTeN1e/OfSkFJ37M8NqPOwoSXLHo7Q=="
          type="audio/wav"
        />
      </audio>

      <div className="text-center space-y-6">
        <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          {isBreak ? "Break Time" : "Focus Time"}
          {isInSharedSession && <span className="ml-2 text-xs">{isHost ? "(Host)" : "(Participant)"}</span>}
        </div>

        <div className="relative flex items-center justify-center">
          <svg className="w-80 h-80 transform -rotate-90" viewBox="0 0 100 100">
            {/* Background circle */}
            <circle
              cx="50"
              cy="50"
              r="45"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
              className="text-muted-foreground/20"
            />
            {/* Progress circle */}
            <circle
              cx="50"
              cy="50"
              r="45"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
              strokeDasharray={`${2 * Math.PI * 45}`}
              strokeDashoffset={`${2 * Math.PI * 45 * (1 - progressPercentage / 100)}`}
              className="text-foreground transition-all duration-1000 ease-linear"
              strokeLinecap="round"
            />
          </svg>

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-5xl md:text-6xl font-bold font-mono tabular-nums">{formatTime(timeLeft)}</div>
          </div>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex items-center space-x-4">
        <Button onClick={handleStart} size="lg" className="h-12 px-8" disabled={isInSharedSession && !isHost}>
          {isRunning ? (
            <>
              <Pause className="mr-2 h-4 w-4" />
              Pause
            </>
          ) : (
            <>
              <Play className="mr-2 h-4 w-4" />
              Start
            </>
          )}
        </Button>

        <Button
          onClick={handleReset}
          variant="outline"
          size="lg"
          className="h-12 px-8 bg-transparent"
          disabled={isInSharedSession && !isHost}
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          Reset
        </Button>

        <Button
          onClick={handleBreak}
          variant="outline"
          size="lg"
          className="h-12 px-8 bg-transparent"
          disabled={isInSharedSession && !isHost}
        >
          <Coffee className="mr-2 h-4 w-4" />
          Break
        </Button>
      </div>

      {/* Preset Times */}
      <div className="space-y-4">
        <div className="text-sm font-medium text-muted-foreground text-center">Quick Select</div>
        <div className="flex flex-wrap justify-center gap-2">
          {PRESET_TIMES.map((minutes) => (
            <Button
              key={minutes}
              onClick={() => handlePresetTime(minutes)}
              variant="secondary"
              size="sm"
              className="h-10 px-4"
              disabled={isInSharedSession && !isHost}
            >
              {minutes}m
            </Button>
          ))}
        </div>
      </div>

      {/* Custom Time Input */}
      <div className="space-y-2">
        <div className="text-sm font-medium text-muted-foreground text-center">Custom Time</div>
        <div className="flex items-center space-x-2">
          <Input
            type="number"
            placeholder="Minutes"
            value={customTime}
            onChange={(e) => setCustomTime(e.target.value)}
            className="w-24 text-center"
            min="1"
            max="999"
            disabled={isInSharedSession && !isHost}
          />
          <Button
            onClick={handleCustomTime}
            variant="outline"
            size="sm"
            disabled={!customTime || Number.parseInt(customTime) <= 0 || (isInSharedSession && !isHost)}
          >
            Set
          </Button>
        </div>
      </div>

      {isInSharedSession && !isHost && (
        <div className="text-xs text-muted-foreground text-center">Only the host can control the timer</div>
      )}
    </div>
  )
}
