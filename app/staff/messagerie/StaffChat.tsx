"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Send } from "lucide-react";
import type { ChatChannel, ChatMessage } from "@/lib/chat";

export default function StaffChat() {
  const [loadingChannels, setLoadingChannels] = useState(true);
  const [channels, setChannels] = useState<ChatChannel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [newChannelName, setNewChannelName] = useState("");
  const [showNewChannel, setShowNewChannel] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      })
      .finally(() => {
        if (!cancelled) setLoadingChannels(false);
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
    setError(null);
    const res = await fetch("/api/chat/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channelId: activeChannelId, content }),
    });
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error || "Impossible d'envoyer le message.");
      setDraft(content);
    }
  };

  const createChannel = async () => {
    const name = newChannelName.trim();
    if (!name) return;
    setError(null);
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
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error || "Impossible de créer le salon.");
    }
  };

  if (loadingChannels) {
    return (
      <div className="flex flex-1 items-center justify-center rounded-2xl border border-border">
        <p className="text-sm text-foreground-muted">Chargement…</p>
      </div>
    );
  }

  if (channels.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-border p-8 text-center">
        <p className="text-sm font-medium">Messagerie non configurée</p>
        <p className="max-w-sm text-sm text-foreground-muted">
          La base de données (Redis) nécessaire au stockage des salons et messages n&apos;est pas encore
          reliée au site.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-border">
      <div className="flex items-center gap-2 overflow-x-auto border-b border-border bg-background-elevated px-3 py-2">
        {channels.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveChannelId(c.id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm transition-colors ${
              c.id === activeChannelId
                ? "bg-clk-danger/10 font-medium text-clk-danger"
                : "text-foreground-muted hover:bg-background hover:text-foreground"
            }`}
          >
            # {c.name}
          </button>
        ))}

        {showNewChannel ? (
          <div className="flex shrink-0 items-center gap-1">
            <input
              autoFocus
              value={newChannelName}
              onChange={(e) => setNewChannelName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") createChannel();
                if (e.key === "Escape") setShowNewChannel(false);
              }}
              placeholder="Nom du salon"
              className="w-32 rounded-full border border-border bg-background px-3 py-1 text-sm outline-none focus:border-clk-danger/60"
            />
            <button
              onClick={createChannel}
              className="rounded-full bg-clk-danger px-3 py-1 text-xs font-semibold text-white"
            >
              OK
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowNewChannel(true)}
            className="ml-1 flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 text-xs text-foreground-muted hover:text-foreground"
            aria-label="Nouveau salon"
          >
            <Plus className="h-4 w-4" /> Salon
          </button>
        )}
      </div>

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

      {error && <p className="px-4 pb-1 text-xs text-clk-danger">{error}</p>}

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
          className="flex items-center gap-1.5 rounded-full bg-clk-danger px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <Send className="h-4 w-4" /> Envoyer
        </button>
      </div>
    </div>
  );
}
