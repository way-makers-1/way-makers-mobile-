"use client";

import { useState, useRef, useEffect } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/components/providers/AuthProvider";

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
}

export default function AIAssistantPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hello Admin! I can help you publish announcements, send notifications, or draft courses. Just tell me what you need."
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: "user", content: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/admin/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg.content }),
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Failed to process request");
      }

      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), role: "assistant", content: data.reply }
      ]);
    } catch (err: unknown) {
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), role: "system", content: `Error: ${(err as Error).message}` }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!user || (user.role !== "admin" && user.role !== "owner" && user.role !== "super_admin")) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <p className="text-ink-muted">{"You do not have permission to access this page."}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader 
        title="Admin AI Assistant" 
        description="Talk to the AI to auto-publish content, announcements, and notifications." 
      />

      <Card className="flex flex-col h-[65vh]">
        <CardBody className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                  msg.role === "user"
                    ? "bg-brand text-brand-fg"
                    : msg.role === "system"
                    ? "bg-rose-100 text-rose-800 border border-rose-200"
                    : "bg-surface-subtle text-ink border border-surface-border"
                }`}
                style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
              >
                {msg.content}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="max-w-[80%] rounded-2xl px-4 py-3 text-sm bg-surface-subtle text-ink-muted border border-surface-border flex items-center space-x-2">
                <span className="animate-pulse">●</span>
                <span className="animate-pulse delay-100">●</span>
                <span className="animate-pulse delay-200">●</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </CardBody>

        <div className="p-4 border-t border-surface-border bg-surface">
          <form onSubmit={sendMessage} className="flex gap-2">
            <Input
              label="Instruction"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your instruction or paste the data here..."
              className="flex-1"
              disabled={isLoading}
              autoComplete="off"
            />
            <Button type="submit" disabled={!input.trim() || isLoading} className="bg-brand text-brand-fg font-semibold px-6">
              {"Send"}
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
