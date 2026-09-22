"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Send, Trash2, Paperclip, X, FileText } from "lucide-react";
import type { ChatChannel, ChatMessage, ChatAttachment } from "@/lib/chat";

const MAX_FILE_SIZE = 4 * 1024 * 1024;

export type ChatMember = { id: string; displayName: string; avatarUrl: string | null };

/** Détecte "@fragment" juste avant le curseur, pour piloter le menu de mentions. */
function getMentionQuery(text: string, cursor: number): string | null {
  const before = text.slice(0, cursor);
  const match = before.match(/@([^\s@]*)$/);
  return match ? match[1] : null;
}

/** Met en valeur les "@Nom" correspondant à des membres connus dans le texte affiché. */
function renderContent(content: string, members: ChatMember[]) {
  if (members.length === 0 || !content.includes("@")) return content;

  const names = [...new Set(members.map((m) => m.displayName))].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`@(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g");

  const parts: Array<string | { mention: string }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(content)) !== null) {
    if (match.index > lastIndex) parts.push(content.slice(lastIndex, match.index));
    parts.push({ mention: match[0] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < content.length) parts.push(content.slice(lastIndex));

  return parts.map((part, i) =>
    typeof part === "string" ? (
      <span key={i}>{part}</span>
    ) : (
      <span key={i} className="rounded bg-clk-danger/10 px-1 font-medium text-clk-danger">
        {part.mention}
      </span>
    )
  );
}

export default function MemberChat({
  members,
  canManageChannels,
}: {
  members: ChatMember[];
  canManageChannels: boolean;
}) {
  const [loadingChannels, setLoadingChannels] = useState(true);
  const [channels, setChannels] = useState<ChatChannel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [newChannelName, setNewChannelName] = useState("");
  const [showNewChannel, setShowNewChannel] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [pendingAttachment, setPendingAttachment] = useState<ChatAttachment | null>(null);
  const [uploading, setUploading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/messagerie/channels")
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
      const res = await fetch(`/api/messagerie/messages?channelId=${activeChannelId}`);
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

  const mentionSuggestions = mentionQuery !== null
    ? members
        .filter((m) => m.displayName.toLowerCase().includes(mentionQuery.toLowerCase()))
        .slice(0, 6)
    : [];

  const applyMention = (name: string) => {
    const input = inputRef.current;
    const cursor = input?.selectionStart ?? draft.length;
    const before = draft.slice(0, cursor).replace(/@([^\s@]*)$/, `@${name} `);
    const after = draft.slice(cursor);
    const next = before + after;
    setDraft(next);
    setMentionQuery(null);
    requestAnimationFrame(() => {
      input?.focus();
      const pos = before.length;
      input?.setSelectionRange(pos, pos);
    });
  };

  const handleDraftChange = (value: string, cursor: number) => {
    setDraft(value);
    setMentionQuery(getMentionQuery(value, cursor));
  };

  const pickFile = () => fileInputRef.current?.click();

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > MAX_FILE_SIZE) {
      setError("Fichier trop volumineux (max 4 Mo).");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/messagerie/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Échec de l'envoi du fichier.");
        return;
      }
      setPendingAttachment(data);
    } catch {
      setError("Erreur réseau lors de l'envoi du fichier.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const send = async () => {
    const content = draft.trim();
    if (!content && !pendingAttachment) return;
    if (!activeChannelId) return;
    setDraft("");
    setError(null);
    const attachment = pendingAttachment;
    setPendingAttachment(null);
    const res = await fetch("/api/messagerie/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channelId: activeChannelId, content, attachment }),
    });
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error || "Impossible d'envoyer le message.");
      setDraft(content);
      setPendingAttachment(attachment);
    }
  };

  const createChannel = async () => {
    const name = newChannelName.trim();
    if (!name) return;
    setError(null);
    const res = await fetch("/api/messagerie/channels", {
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

  const removeChannel = async (id: string) => {
    if (!window.confirm("Supprimer ce salon et tous ses messages ?")) return;
    const remaining = channels.filter((c) => c.id !== id);
    setChannels(remaining);
    if (activeChannelId === id) setActiveChannelId(remaining[0]?.id ?? null);
    await fetch(`/api/messagerie/channels/${id}`, { method: "DELETE" });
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
    <div className="flex flex-1 overflow-hidden rounded-2xl border border-border">
      <aside className="flex w-52 shrink-0 flex-col overflow-y-auto border-r border-border bg-background-elevated p-2">
        <div className="space-y-0.5">
          {channels.map((c) => (
            <div
              key={c.id}
              className={`group flex items-center rounded-lg text-sm transition-colors ${
                c.id === activeChannelId
                  ? "bg-clk-danger/10 font-medium text-clk-danger"
                  : "text-foreground-muted hover:bg-background hover:text-foreground"
              }`}
            >
              <button onClick={() => setActiveChannelId(c.id)} className="min-w-0 flex-1 truncate px-3 py-2 text-left">
                # {c.name}
              </button>
              {canManageChannels && (
                <button
                  onClick={() => removeChannel(c.id)}
                  className="mr-1 shrink-0 rounded-md p-1.5 opacity-0 hover:bg-clk-danger/10 hover:text-clk-danger group-hover:opacity-100"
                  aria-label={`Supprimer ${c.name}`}
                  title="Supprimer le salon"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        {canManageChannels && (
          <div className="mt-2 border-t border-border pt-2">
            {showNewChannel ? (
              <div className="flex items-center gap-1 px-1">
                <input
                  autoFocus
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") createChannel();
                    if (e.key === "Escape") setShowNewChannel(false);
                  }}
                  placeholder="Nom du salon"
                  className="w-full min-w-0 rounded-md border border-border bg-background px-2 py-1 text-xs outline-none focus:border-clk-danger/60"
                />
                <button onClick={createChannel} className="shrink-0 rounded-md bg-clk-danger px-2 py-1 text-xs font-semibold text-white">
                  OK
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowNewChannel(true)}
                className="flex w-full items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-foreground-muted hover:text-foreground"
              >
                <Plus className="h-4 w-4" /> Nouveau salon
              </button>
            )}
          </div>
        )}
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
                {m.content && (
                  <p className="whitespace-pre-wrap break-words text-sm">
                    {renderContent(m.content, members)}
                  </p>
                )}
                {m.attachment &&
                  (m.attachment.contentType.startsWith("image/") ? (
                    <a href={m.attachment.url} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={m.attachment.url}
                        alt={m.attachment.name}
                        className="mt-1.5 max-h-64 max-w-xs rounded-lg border border-border object-contain"
                      />
                    </a>
                  ) : (
                    <a
                      href={m.attachment.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 flex max-w-xs items-center gap-2 rounded-lg border border-border bg-background-elevated px-3 py-2 text-sm hover:border-clk-danger/60"
                    >
                      <FileText className="h-4 w-4 shrink-0 text-foreground-muted" />
                      <span className="truncate">{m.attachment.name}</span>
                    </a>
                  ))}
              </div>
            </div>
          ))}
          {messages.length === 0 && (
            <p className="text-center text-sm text-foreground-muted">Aucun message pour l&apos;instant.</p>
          )}
          <div ref={bottomRef} />
        </div>

        {error && <p className="px-4 pb-1 text-xs text-clk-danger">{error}</p>}

        {pendingAttachment && (
          <div className="mx-4 mb-2 flex items-center gap-2 rounded-lg border border-border bg-background-elevated px-3 py-2 text-sm">
            {pendingAttachment.contentType.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={pendingAttachment.url} alt="" className="h-8 w-8 rounded object-cover" />
            ) : (
              <FileText className="h-4 w-4 text-foreground-muted" />
            )}
            <span className="min-w-0 flex-1 truncate text-foreground-muted">{pendingAttachment.name}</span>
            <button
              onClick={() => setPendingAttachment(null)}
              className="shrink-0 text-foreground-muted hover:text-foreground"
              aria-label="Retirer la pièce jointe"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="relative flex gap-2 border-t border-border p-3">
          {mentionSuggestions.length > 0 && (
            <div className="absolute bottom-full left-3 mb-1 w-56 overflow-hidden rounded-xl border border-border bg-background shadow-lg">
              {mentionSuggestions.map((m) => (
                <button
                  key={m.id}
                  onClick={() => applyMention(m.displayName)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-background-elevated"
                >
                  {m.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.avatarUrl} alt="" className="h-6 w-6 rounded-full" />
                  ) : (
                    <span className="h-6 w-6 rounded-full bg-clk-primary" />
                  )}
                  {m.displayName}
                </button>
              ))}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            hidden
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
          />
          <button
            onClick={pickFile}
            disabled={uploading}
            className="shrink-0 rounded-full border border-border p-2 text-foreground-muted transition-colors hover:border-clk-danger/60 hover:text-foreground disabled:opacity-50"
            aria-label="Joindre un fichier"
            title="Joindre un fichier"
          >
            <Paperclip className="h-4 w-4" />
          </button>

          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => handleDraftChange(e.target.value, e.target.selectionStart ?? e.target.value.length)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                if (mentionSuggestions.length > 0) {
                  e.preventDefault();
                  applyMention(mentionSuggestions[0].displayName);
                } else {
                  send();
                }
              }
              if (e.key === "Escape") setMentionQuery(null);
            }}
            placeholder="Écrire un message… (@ pour mentionner)"
            className="flex-1 rounded-full border border-border bg-background-elevated px-4 py-2 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-danger/60"
          />
          <button
            onClick={send}
            disabled={uploading}
            className="flex items-center gap-1.5 rounded-full bg-clk-danger px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Send className="h-4 w-4" /> Envoyer
          </button>
        </div>
      </div>
    </div>
  );
}
