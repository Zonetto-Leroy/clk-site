"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatChannel, ChatMessage } from "@/lib/chat";

export default function StaffChat() {
  const [channels, setChannels] = useState<ChatChannel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [newChannelName, setNewChannelName] = useState("");
  const [showNewChannel, setShowNewChannel] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/chat/channels")
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        const list: ChatChannel[] = data.channels || [];
        setChannels(list);
        setActiveChannelId((current) => current ?? list[0]?.id ?? null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeChannelId) return;
    let cancelled = false;

    async function poll() {
      const res = await fetch(`/api/chat/messages?channelId=${activeChannelId}`);
      if (!res.ok || cancelled) return;
      const data = await res.json();
      if (!cancelled) setMessages(data.messages || []);
    }

    poll();
    const interval = setInterval(poll, 3000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activeChannelId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    const content = draft.trim();
    if (!content || !activeChannelId) return;
    setDraft("");
    const res = await fetch("/api/chat/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channelId: activeChannelId, content }),
    });
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
    }
  };

  const createChannel = async () => {
    const name = newChannelName.trim();
    if (!name) return;
    const res = await fetch("/api/chat/channels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const data = await res.json();
      setChannels((prev) => [...prev, data.channel]);
      setActiveChannelId(data.channel.id);
      setNewChannelName("");
      setShowNewChannel(false);
    }
  };

  return (
    <div className="flex flex-1 overflow-hidden rounded-2xl border border-border">
      <aside className="w-56 shrink-0 overflow-y-auto border-r border-border bg-background-elevated p-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Salons
          </span>
          <button
            onClick={() => setShowNewChannel((v) => !v)}
            className="rounded-full px-2 text-lg text-foreground-muted hover:text-foreground"
            aria-label="Nouveau salon"
          >
            +
          </button>
        </div>

        {showNewChannel && (
          <div className="mt-2 flex gap-1 px-1">
            <input
              value={newChannelName}
              onChange={(e) => setNewChannelName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createChannel()}
              placeholder="Nom du salon"
              className="min-w-0 flex-1 rounded-md border border-border bg-background px-2 py-1 text-xs outline-none focus:border-clk-danger/60"
            />
            <button
              onClick={createChannel}
              className="rounded-md bg-clk-danger px-2 text-xs font-semibold text-white"
            >
              OK
            </button>
          </div>
        )}

        <div className="mt-2 space-y-0.5">
          {channels.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveChannelId(c.id)}
              className={`block w-full truncate rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${
                c.id === activeChannelId
                  ? "bg-clk-danger/10 text-clk-danger"
                  : "text-foreground-muted hover:bg-background hover:text-foreground"
              }`}
            >
              # {c.name}
            </button>
          ))}
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.map((m) => (
            <div key={m.id} className="flex items-start gap-2">
              {m.authorAvatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.authorAvatarUrl} alt="" className="mt-0.5 h-8 w-8 shrink-0 rounded-full" />
              ) : (
                <span className="mt-0.5 h-8 w-8 shrink-0 rounded-full bg-clk-primary" />
              )}
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-medium">{m.authorName}</span>
                  <span className="text-xs text-foreground-muted">
                    {new Date(m.timestamp).toLocaleTimeString("fr-FR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm">{m.content}</p>
              </div>
            </div>
          ))}
          {messages.length === 0 && (
            <p className="text-center text-sm text-foreground-muted">Aucun message pour l&apos;instant.</p>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="flex gap-2 border-t border-border p-3">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Écrire un message…"
            className="flex-1 rounded-full border border-border bg-background-elevated px-4 py-2 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-danger/60"
          />
          <button
            onClick={send}
            className="rounded-full bg-clk-danger px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Envoyer
          </button>
        </div>
      </div>
    </div>
  );
}
