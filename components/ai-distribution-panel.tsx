"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import type { Donation, Shelter, DistributionPlan } from "@/lib/types"
import { Bot, Sparkles, Send, RotateCcw, Zap, AlertTriangle, MapPin, Clock, TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
}

interface AIDistributionPanelProps {
  selectedDonation: Donation | null
  shelters: Shelter[]
  onDistributionPlanGenerated: (plans: DistributionPlan[]) => void
  newDonationTrigger?: Donation | null
}

// Simple markdown-like formatter for AI responses
function FormattedMessage({ content }: { content: string }) {
  if (!content) return <span>...</span>

  // Parse the content into formatted elements
  const lines = content.split("\n")
  const elements: React.ReactNode[] = []

  lines.forEach((line, i) => {
    const trimmed = line.trim()

    // Headers with **text**
    if (trimmed.startsWith("**") && trimmed.endsWith("**") && !trimmed.includes("**:") && trimmed.length > 4) {
      const headerText = trimmed.slice(2, -2)
      elements.push(
        <h3 key={i} className="font-semibold text-foreground mt-3 mb-1.5 first:mt-0 flex items-center gap-2">
          {headerText.toLowerCase().includes("urgent") || headerText.toLowerCase().includes("critical") ? (
            <AlertTriangle className="h-4 w-4 text-destructive" />
          ) : headerText.toLowerCase().includes("recommend") ? (
            <TrendingUp className="h-4 w-4 text-primary" />
          ) : headerText.toLowerCase().includes("summary") ? (
            <Sparkles className="h-4 w-4 text-amber-500" />
          ) : null}
          {headerText}
        </h3>
      )
      return
    }

    // Section headers like **Summary**:
    if (trimmed.match(/^\*\*[^*]+\*\*:/)) {
      const headerText = trimmed.match(/^\*\*([^*]+)\*\*:/)?.[1] || ""
      const rest = trimmed.replace(/^\*\*[^*]+\*\*:/, "").trim()
      elements.push(
        <div key={i} className="mt-3 first:mt-0">
          <h3 className="font-semibold text-foreground mb-1 flex items-center gap-2">
            {headerText.toLowerCase().includes("urgent") || headerText.toLowerCase().includes("alert") ? (
              <AlertTriangle className="h-4 w-4 text-destructive" />
            ) : headerText.toLowerCase().includes("recommend") ? (
              <TrendingUp className="h-4 w-4 text-primary" />
            ) : headerText.toLowerCase().includes("analysis") ? (
              <Sparkles className="h-4 w-4 text-amber-500" />
            ) : null}
            {headerText}
          </h3>
          {rest && <p className="text-muted-foreground">{rest}</p>}
        </div>
      )
      return
    }

    // Bullet points with shelter names **[Name]**
    if (trimmed.startsWith("- **") && trimmed.includes("**")) {
      const match = trimmed.match(/^- \*\*([^*]+)\*\*(.*)$/)
      if (match) {
        const [, name, rest] = match
        const isUrgent = rest.toLowerCase().includes("critical")
        elements.push(
          <div
            key={i}
            className={cn(
              "ml-2 my-2 p-2.5 rounded-lg border-l-3",
              isUrgent
                ? "bg-destructive/10 border-l-destructive"
                : "bg-muted/50 border-l-primary"
            )}
          >
            <div className="flex items-center gap-2 font-medium">
              <MapPin className={cn("h-3.5 w-3.5", isUrgent ? "text-destructive" : "text-primary")} />
              {name}
            </div>
            {rest && (
              <p className="text-sm text-muted-foreground mt-1 ml-5">
                {rest.replace(/^[\s-]+/, "")}
              </p>
            )}
          </div>
        )
        return
      }
    }

    // Sub-bullets with details
    if (trimmed.startsWith("- ") && !trimmed.startsWith("- **")) {
      const text = trimmed.slice(2)
      const isUrgency = text.toLowerCase().includes("urgency:")
      const isDistance = text.toLowerCase().includes("distance:")
      const isWhy = text.toLowerCase().includes("why:")

      elements.push(
        <div key={i} className="ml-7 flex items-start gap-2 text-sm py-0.5">
          {isUrgency ? (
            <AlertTriangle className="h-3.5 w-3.5 mt-0.5 text-amber-500 flex-shrink-0" />
          ) : isDistance ? (
            <Clock className="h-3.5 w-3.5 mt-0.5 text-blue-500 flex-shrink-0" />
          ) : isWhy ? (
            <Sparkles className="h-3.5 w-3.5 mt-0.5 text-primary flex-shrink-0" />
          ) : (
            <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground mt-1.5 flex-shrink-0" />
          )}
          <span className="text-muted-foreground">
            {text.split(/(\*\*[^*]+\*\*)/).map((part, j) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return <strong key={j} className="text-foreground">{part.slice(2, -2)}</strong>
              }
              return part
            })}
          </span>
        </div>
      )
      return
    }

    // Regular text with inline **bold**
    if (trimmed) {
      elements.push(
        <p key={i} className="text-muted-foreground my-1">
          {trimmed.split(/(\*\*[^*]+\*\*)/).map((part, j) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return <strong key={j} className="text-foreground">{part.slice(2, -2)}</strong>
            }
            return part
          })}
        </p>
      )
    } else if (i > 0 && lines[i - 1]?.trim()) {
      // Empty line adds spacing
      elements.push(<div key={i} className="h-1" />)
    }
  })

  return <div className="space-y-0.5">{elements}</div>
}

const quickActions = [
  {
    id: "urgent",
    label: "Urgent Needs",
    prompt: "Which shelters urgently need food right now? Show me the most critical ones.",
  },
  {
    id: "overview",
    label: "Overview",
    prompt: "Give me a quick overview of the current shelter network status and active donations.",
  },
  {
    id: "optimize",
    label: "Optimize",
    prompt: "Help me optimize distribution for pending donations based on shelter needs and distances.",
  },
]

export function AIDistributionPanel({
  selectedDonation,
  shelters,
  onDistributionPlanGenerated,
  newDonationTrigger,
}: AIDistributionPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hi! I'm your AI Distribution Assistant powered by NVIDIA Nemotron.\n\nI help optimize food distribution from restaurants to shelters in need. Post food using the form, and I'll suggest the best shelters based on urgency and distance.\n\nUse the quick actions below or ask me anything!",
    },
  ])
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [lastProcessedDonation, setLastProcessedDonation] = useState<string | null>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [messages])

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    }

    setMessages((prev) => [...prev, userMessage])
    setIsLoading(true)

    const assistantId = `assistant-${Date.now()}`
    setMessages((prev) => [...prev, { id: assistantId, role: "assistant", content: "" }])

    try {
      const response = await fetch("/api/ai-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`HTTP error! status: ${response.status}, body: ${errorText}`)
      }

      const reader = response.body?.getReader()
      if (!reader) throw new Error("No reader available")

      const decoder = new TextDecoder()
      let buffer = ""
      let fullContent = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n")
        buffer = lines.pop() || ""

        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith("data:")) {
            const data = trimmed.slice(5).trim()
            if (data === "[DONE]") continue
            
            try {
              const parsed = JSON.parse(data)
              if (parsed.textDelta) {
                fullContent += parsed.textDelta
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, content: fullContent } : m
                  )
                )
              }
            } catch {
              // Skip invalid JSON
            }
          }
        }
      }

      // If no content received, show error
      if (!fullContent) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: "I couldn't generate a response. Please try again." }
              : m
          )
        )
      }
    } catch (error) {
      console.error("Error sending message:", error)
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: `Sorry, I encountered an error: ${error instanceof Error ? error.message : "Unknown error"}. Please try again.` }
            : m
        )
      )
    } finally {
      setIsLoading(false)
    }
  }, [messages, isLoading])

  // Auto-analyze when new donation posted
  useEffect(() => {
    if (newDonationTrigger && newDonationTrigger.id !== lastProcessedDonation) {
      setLastProcessedDonation(newDonationTrigger.id)
      
      const prompt = `A new food donation was just posted! Please analyze and recommend the best distribution:
- Food: ${newDonationTrigger.food_type}
- Quantity: ${newDonationTrigger.quantity} servings  
- Pickup radius: ${newDonationTrigger.pickup_radius_km}km

Which shelters should receive this food based on their urgency and distance?`

      sendMessage(prompt)
    }
  }, [newDonationTrigger, lastProcessedDonation, sendMessage])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim()) return
    sendMessage(inputValue)
    setInputValue("")
  }

  const handleReset = () => {
    setMessages([
      {
        id: "welcome-reset",
        role: "assistant",
        content: "Conversation reset! I'm ready to help with food distribution. What would you like to know?",
      },
    ])
    setLastProcessedDonation(null)
  }

  return (
    <Card className="h-full flex flex-col border-primary/20">
      <CardHeader className="pb-3 border-b flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10">
              <Bot className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                AI Assistant
                <Badge variant="secondary" className="text-xs font-normal">
                  <Sparkles className="h-3 w-3 mr-1" />
                  Nemotron
                </Badge>
              </CardTitle>
              <CardDescription>Ask me about distribution</CardDescription>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={handleReset} disabled={isLoading}>
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      {/* Quick Actions */}
      <div className="px-4 py-3 border-b bg-muted/30 flex-shrink-0">
        <p className="text-xs font-medium text-muted-foreground mb-2">Quick Actions</p>
        <div className="flex flex-wrap gap-2">
          {quickActions.map((action) => (
            <Button
              key={action.id}
              variant="outline"
              size="sm"
              onClick={() => sendMessage(action.prompt)}
              disabled={isLoading}
              className="text-xs h-7"
            >
              {action.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <CardContent className="flex-1 p-0 overflow-hidden min-h-0">
        <ScrollArea className="h-full" ref={scrollRef}>
          <div className="p-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex gap-3",
                  message.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                {message.role === "assistant" && (
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Zap className="h-4 w-4 text-primary" />
                  </div>
                )}
                <div
                  className={cn(
                    "rounded-lg px-4 py-2.5 max-w-[85%] text-sm",
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  )}
                >
                  {message.role === "assistant" ? (
                      <FormattedMessage content={message.content} />
                    ) : (
                      <div className="whitespace-pre-wrap">{message.content}</div>
                    )}
                </div>
              </div>
            ))}

            {isLoading && messages[messages.length - 1]?.content === "" && (
              <div className="flex gap-3 items-center">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <Spinner className="h-4 w-4 text-primary" />
                </div>
                <div className="text-sm text-muted-foreground">Analyzing data...</div>
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>

      {/* Input */}
      <div className="p-4 border-t flex-shrink-0">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask about shelters or distribution..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={isLoading || !inputValue.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </Card>
  )
}
