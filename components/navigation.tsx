"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { History, Timer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"

export function Navigation() {
  const pathname = usePathname()

  return (
    <nav className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-mono font-semibold">
            <Timer className="w-5 h-5" />
            <span>Pomodoro</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link href="/">
              <Button variant={pathname === "/" ? "default" : "ghost"} size="sm" className="gap-2">
                <Timer className="w-4 h-4" />
                Timer
              </Button>
            </Link>
            <Link href="/history">
              <Button variant={pathname === "/history" ? "default" : "ghost"} size="sm" className="gap-2">
                <History className="w-4 h-4" />
                History
              </Button>
            </Link>
          </div>
        </div>

        <ThemeToggle />
      </div>
    </nav>
  )
}
