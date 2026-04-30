// src/app/chat/page.tsx
"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Conversation,
  ConversationContent,
  ConversationDownload,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/chat/conversation";
import {
  Message,
  MessageAction,
  MessageContent,
  MessageResponse,
} from "@/components/chat/message";
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/chat/prompt-input";
import { Shimmer } from "@/components/chat/shimmer";
import { Suggestion, Suggestions } from "@/components/chat/suggestion";
import {
  BotIcon,
  CheckIcon,
  CopyIcon,
  DatabaseIcon,
  MessageSquareText,
  RefreshCwIcon,
  SquareIcon,
  TimerIcon,
  Trash2Icon,
  UserIcon,
  ZapIcon,
} from "lucide-react";

// ── Constants ─────────────────────────────────────────────────────────────────
const MAX_CHARS = 2000;

const STARTER_SUGGESTIONS = [
  "Summarize the uploaded document",
  "What are the key points?",
  "What topics are discussed?",
  "List the main conclusions",
  "What decisions were made?",
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatTime(date: Date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Module-level timestamp cache (no state/effect needed)
const _msgTimestamps: Record<string, string> = {};
function getMessageTime(id: string): string {
  if (!_msgTimestamps[id]) _msgTimestamps[id] = formatTime(new Date());
  return _msgTimestamps[id];
}

// ── Copy hook ─────────────────────────────────────────────────────────────────
function useCopyToClipboard(timeout = 1500) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(
    (text: string) => {
      navigator.clipboard.writeText(text).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), timeout);
      });
    },
    [timeout],
  );
  return { copied, copy };
}

// ── Sub-components ────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const { copied, copy } = useCopyToClipboard();
  return (
    <MessageAction
      tooltip={copied ? "Copied!" : "Copy response"}
      onClick={() => copy(text)}
      aria-label="Copy response"
    >
      {copied ? (
        <CheckIcon className="size-3.5" />
      ) : (
        <CopyIcon className="size-3.5" />
      )}
    </MessageAction>
  );
}

/** Animated three-dot indicator while tokens are streaming */
function StreamingDots() {
  return (
    <div className="flex items-center gap-1 px-1 py-0.5" aria-label="AI is responding">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="inline-block size-1.5 rounded-full bg-violet-500"
          animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1, 0.8] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

/** Live status pill in the header */
function StatusPill({ status }: { status: string }) {
  const map: Record<string, { label: string; pulse: boolean; color: string }> = {
    ready:     { label: "Ready",      pulse: false, color: "text-white/40" },
    submitted: { label: "Thinking…",  pulse: true,  color: "text-violet-300" },
    streaming: { label: "Streaming…", pulse: true,  color: "text-violet-300" },
    error:     { label: "Error",      pulse: false, color: "text-red-400" },
  };
  const cfg = map[status] ?? map.ready;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] tabular-nums ${cfg.color}`}>
      {cfg.pulse && (
        <span className="inline-block size-1.5 animate-pulse rounded-full bg-current" />
      )}
      {cfg.label}
    </span>
  );
}

/** Avatar beside each message bubble */
function MessageAvatar({ role }: { role: "user" | "assistant" }) {
  return (
    <Avatar size="sm" className="mt-0.5 shrink-0">
      <AvatarFallback
        className={
          role === "assistant"
            ? "bg-violet-200 text-violet-800 border border-violet-300"
            : "bg-violet-100 text-violet-700 border border-violet-200"
        }
      >
        {role === "assistant" ? (
          <BotIcon className="size-3.5" />
        ) : (
          <UserIcon className="size-3.5" />
        )}
      </AvatarFallback>
    </Avatar>
  );
}

/** Small pill shown when a tool call finishes with results */
function SourcesFoundPill({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="inline-flex items-center gap-1.5 rounded-full border border-violet-300 bg-violet-100 px-2.5 py-0.5 text-[10px] font-medium text-violet-700"
    >
      <DatabaseIcon className="size-3" />
      Retrieved {count} source{count !== 1 ? "s" : ""}
    </motion.div>
  );
}

/** Rate-limit banner with live countdown */
function RateLimitBanner({
  secondsLeft,
  rawMessage,
  allExhausted,
}: {
  secondsLeft: number;
  rawMessage: string | null;
  allExhausted: boolean;
}) {
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timeStr = mins > 0 ? `${mins}m ${secs.toString().padStart(2, "0")}s` : `${secs}s`;

  // Pull the token numbers from the raw Groq message if available
  const limitMatch = rawMessage?.match(/Limit (\d+), Used (\d+)/);
  const limitK = limitMatch ? (parseInt(limitMatch[1], 10) / 1000).toFixed(0) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="mb-3 overflow-hidden rounded-lg border border-amber-500/30 bg-amber-500/8 p-4"
    >
      <div className="flex items-start gap-3">
        <ZapIcon className="mt-0.5 size-4 shrink-0 text-amber-600" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-amber-800">
            {allExhausted ? "All free-tier models exhausted" : "Free-tier daily limit reached"}
          </p>
          <p className="mt-0.5 text-xs text-violet-700/80">
            {allExhausted
              ? "All 3 fallback models (Llama 3.3 70B → Llama 4 Scout 17B → Llama 3.1 8B) have hit their daily quota on Groq\'s free tier."
              : `This chatbot auto-rotates across Groq\'s free models (Llama 3.3 70B, Llama 4 Scout 17B, Llama 3.1 8B)${limitK ? ` — ${limitK}K tokens/day per model` : ""}.`}
          </p>
          {secondsLeft > 0 && (
            <div className="mt-2.5 flex items-center gap-2">
              <TimerIcon className="size-3.5 shrink-0 text-amber-600 animate-pulse" />
              <span className="text-xs font-medium text-amber-800">
                Resets in{" "}
                <span className="font-mono tabular-nums">{timeStr}</span>
                {" "}— the input will unlock automatically.
              </span>
            </div>
          )}
          {secondsLeft === 0 && (
            <p className="mt-2 text-xs font-medium text-emerald-700">
              ✓ Quota should be reset — you can try again now.
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/** Clear chat confirmation dialog */
function ClearChatButton({ onClear }: { onClear: () => void }) {
  return (
    <AlertDialog>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="size-8 text-white/30 hover:bg-red-500/10 hover:text-red-400">
                <Trash2Icon className="size-3.5" />
                <span className="sr-only">Clear conversation</span>
              </Button>
            </AlertDialogTrigger>
          </TooltipTrigger>
          <TooltipContent>Clear conversation</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Clear conversation?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently remove all messages in this session. You cannot undo this.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onClear} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            Clear
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function RAGChatBot() {
  const [input, setInput] = useState("");
  const [chatError, setChatError] = useState<string | null>(null);
  const [isRateLimit, setIsRateLimit] = useState(false);
  const [allModelsExhausted, setAllModelsExhausted] = useState(false);
  // Countdown in seconds until the rate limit resets (null = no active countdown)
  const [rateLimitSecondsLeft, setRateLimitSecondsLeft] = useState<number | null>(null);
  // Raw Groq error message (to parse token counts etc.)
  const [rawRateLimitMsg, setRawRateLimitMsg] = useState<string | null>(null);

  const { messages, sendMessage, stop, setMessages, regenerate, status } = useChat({
    onError: async (err) => {
      try {
        const body = JSON.parse(err.message);
        if (body?.error === "rate_limit") {
          setIsRateLimit(true);
          setChatError(body.message);
          setRawRateLimitMsg(body.message ?? null);
          setAllModelsExhausted(!!body.allModelsExhausted);
          if (typeof body.retryAfterSeconds === "number" && body.retryAfterSeconds > 0) {
            setRateLimitSecondsLeft(Math.ceil(body.retryAfterSeconds));
          }
          return;
        }
      } catch {
        // not JSON
      }
      setIsRateLimit(false);
      setChatError(err.message);
    },
  });

  // Tick the countdown every second
  useEffect(() => {
    if (rateLimitSecondsLeft === null || rateLimitSecondsLeft <= 0) return;
    const id = setTimeout(() => setRateLimitSecondsLeft((s) => (s !== null ? s - 1 : null)), 1000);
    return () => clearTimeout(id);
  }, [rateLimitSecondsLeft]);

  const handleSubmit = useCallback(
    (message: PromptInputMessage) => {
      if (!message.text) return;
      setChatError(null);
      setIsRateLimit(false);
      setAllModelsExhausted(false);
      setRateLimitSecondsLeft(null);
      setRawRateLimitMsg(null);
      sendMessage({ text: message.text });
      setInput("");
    },
    [sendMessage],
  );

  const handleSuggestion = useCallback((suggestion: string) => {
    setInput(suggestion);
  }, []);

  const handleClear = useCallback(() => {
    setMessages([]);
    setChatError(null);
    setIsRateLimit(false);
    setAllModelsExhausted(false);
    setRateLimitSecondsLeft(null);
    setRawRateLimitMsg(null);
  }, [setMessages]);

  const handleRetry = useCallback(() => {
    setChatError(null);
    setIsRateLimit(false);
    setAllModelsExhausted(false);
    setRateLimitSecondsLeft(null);
    setRawRateLimitMsg(null);
    regenerate();
  }, [regenerate]);

  // Stop generation and prune any trailing assistant message that has
  // incomplete tool calls — leaving those in history causes
  // AI_MissingToolResultsError on the very next send.
  const handleStop = useCallback(() => {
    stop();
    setTimeout(() => {
      setMessages((prev) => {
        if (prev.length === 0) return prev;
        const last = prev[prev.length - 1];
        if (last.role !== "assistant") return prev;
        const hasIncomplete = last.parts.some((p) => {
          if (!(p.type as string)?.startsWith("tool-")) return false;
          const state = (p as { state?: string }).state;
          return state !== "output";
        });
        return hasIncomplete ? prev.slice(0, -1) : prev;
      });
    }, 50);
  }, [stop, setMessages]);

  const isBusy = status === "submitted" || status === "streaming";
  const isStreaming = status === "streaming";
  // Use ONLY the locally-managed chatError so that clearing the chat or
  // starting a new submission actually resets the error state. The `error`
  // object from useChat persists across setMessages() calls and would keep
  // the button in the X-icon / error state even after the user clears.
  const hasError = !!chatError;
  // Derive a display status from our local state so the submit button icon
  // resets correctly whenever chatError is cleared.
  const displayStatus = isBusy ? status : (chatError ? "error" : "ready");
  // Block sending while countdown is active (> 0 means still waiting)
  const isRateLimited = isRateLimit && rateLimitSecondsLeft !== null && rateLimitSecondsLeft > 0;
  const charsLeft = MAX_CHARS - input.length;
  const charsNearLimit = charsLeft <= 200;

  // Count of visible user+assistant text messages
  const msgCount = messages.filter((m) =>
    m.parts.some((p) => p.type === "text")
  ).length;

  return (
    <div
      className="flex flex-col items-center px-2 py-4 sm:px-4 sm:py-6"
      style={{
        background: "linear-gradient(135deg, #0a0118 0%, #0f0527 50%, #0a0118 100%)",
        minHeight: "calc(100dvh - 64px)",
      }}
    >
      {/* Ambient glow blob */}
      <div
        className="pointer-events-none fixed left-1/2 top-[30%] -translate-x-1/2 -translate-y-1/2"
        style={{
          width: 700, height: 500, borderRadius: "50%", zIndex: 0,
          background: "radial-gradient(ellipse, rgba(139,92,246,0.14) 0%, transparent 70%)",
        }}
      />

      <div
        className="relative z-10 flex w-full max-w-4xl flex-col"
        style={{ height: "calc(100dvh - 64px - 32px)" }}
      >

      {/* ── Header ── */}
      <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4 sm:gap-4">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white/90 sm:text-2xl">
            <MessageSquareText className="size-4 shrink-0 text-violet-400 sm:size-5" />
            <span className="truncate">Chat with your documents</span>
          </h1>
          <p className="mt-0.5 hidden text-sm text-white/50 sm:block">
            Ask questions about your uploaded PDFs and get grounded answers.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Message count badge — hidden on very small screens */}
          {msgCount > 0 && (
            <motion.span
              key={msgCount}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="hidden items-center rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] tabular-nums text-white/40 sm:inline-flex"
            >
              {msgCount} msg{msgCount !== 1 ? "s" : ""}
            </motion.span>
          )}

          <StatusPill status={status} />

          {/* Clear conversation */}
          {messages.length > 0 && !isBusy && (
            <ClearChatButton onClear={handleClear} />
          )}
        </div>
      </div>

      {/* ── Chat panel ── */}
      <Card
        className="flex min-h-0 flex-1 flex-col border-violet-200 p-2 sm:p-4"
        style={{
          background: "#f5f3ff",
          "--card": "#f5f3ff",
          "--card-foreground": "#1e1b4b",
          "--foreground": "#1e1b4b",
          "--muted-foreground": "#5b21b6",
          "--muted": "#ede9fe",
          "--secondary": "#ddd6fe",
          "--secondary-foreground": "#2e1065",
          "--border": "#c4b5fd",
          "--input": "#ede9fe",
          "--primary": "#7c3aed",
          "--primary-foreground": "#ffffff",
          "--accent": "#ede9fe",
          "--accent-foreground": "#2e1065",
          "--ring": "rgba(124,58,237,0.4)",
          "--destructive": "oklch(0.577 0.245 27.325)",
        } as React.CSSProperties}
      >
          {/* ── Conversation area ── */}
          <div className="relative min-h-0 flex-1">
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-gradient-to-b from-[#f5f3ff] to-transparent" />
            {/* Download button — top-left of conversation panel, not inside scroll area */}
            {messages.length > 0 && (
              <div className="absolute left-10 top-2 z-20">
                <ConversationDownload
                  messages={messages}
                  filename="chat.md"
                  className="size-7 border-violet-200 bg-white/80 text-violet-500 hover:bg-violet-50 hover:text-violet-700 shadow-sm backdrop-blur-sm"
                />
              </div>
            )}

          <Conversation className="h-full">
              <ConversationContent className="px-1 pb-2">
                {/* Empty state */}
                {messages.length === 0 && (
                  <ConversationEmptyState
                    icon={<MessageSquareText className="size-8 text-violet-500" />}
                    title="No messages yet"
                    description="Ask anything about your uploaded documents, or pick a suggestion below."
                  />
              )}

                {/* Messages */}
                <AnimatePresence initial={false}>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    layout
                    initial={{ opacity: 0, y: 14, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {message.parts.map((part, i) => {

                      // ── Completed tool call — show sources-found pill ──
                      if (part.type === "tool-searchKnowledgeBase") {
                        const state = (part as { state?: string; output?: string }).state;
                        const output = (part as { output?: string }).output ?? "";
                        const isSearching = state === "input-streaming" || state === "input";
                        const isDone = state === "output";

                        if (isSearching) {
                          return (
                            <motion.div
                              key={`${message.id}-${i}-searching`}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="flex items-center gap-2 py-1 text-xs font-medium text-violet-600"
                            >
                              <DatabaseIcon className="size-3.5 animate-pulse" />
                              <Shimmer as="span" duration={1.5}>
                                Searching knowledge base…
                              </Shimmer>
                            </motion.div>
                          );
                        }

                        if (isDone) {
                          // Count how many chunks were retrieved from the output text
                          const chunkMatches = output.match(/\[\d+\]/g);
                          const count = chunkMatches ? chunkMatches.length : 0;
                          return (
                            <div key={`${message.id}-${i}-done`} className="mb-1">
                              <SourcesFoundPill count={count} />
                            </div>
                          );
                        }
                        return null;
                      }

                      // ── Text part ──
                      if (part.type === "text") {
                        const timestamp = getMessageTime(message.id);
                        // Only show toolbar/timestamp once streaming is done for this message
                        const isThisStreaming = isStreaming && messages.at(-1)?.id === message.id;
                        return (
                          <Fragment key={`${message.id}-${i}`}>
                            <Message from={message.role}>
                              {/* Avatar + bubble row — items-center so avatar is vertically centred */}
                              <div className={`flex items-center gap-2.5 ${message.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                                <MessageAvatar role={message.role as "user" | "assistant"} />
                                <div className="min-w-0 max-w-[90%] sm:max-w-[85%]">
                                  <MessageContent>
                                    {message.role === "assistant" ? (
                                      <MessageResponse>{part.text}</MessageResponse>
                                    ) : (
                                      part.text
                                    )}
                                  </MessageContent>
                                </div>
                              </div>

                              {/* Timestamp + copy — only shown after message is complete */}
                              <AnimatePresence>
                                {!isThisStreaming && (
                                  <motion.div
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className={`mt-1.5 flex items-center gap-2 ${
                                      message.role === "user" ? "flex-row-reverse" : "flex-row"
                                    } pl-9`}
                                  >
                                    {message.role === "assistant" && part.text && (
                                      <>
                                        <CopyButton text={part.text} />
                                        <span className="text-[10px] font-medium tabular-nums text-violet-400">
                                          {part.text.trim().split(/\s+/).length} words
                                        </span>
                                      </>
                                    )}
                                    <span className="text-[10px] font-medium text-violet-400">
                                      {timestamp}
                                    </span>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </Message>
                          </Fragment>
                        );
                      }

                      return null;
                    })}
                  </motion.div>
                ))}
                </AnimatePresence>

                {/* Thinking placeholder (before first token) */}
                {status === "submitted" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Message from="assistant">
                      <div className="flex gap-2.5">
                        <MessageAvatar role="assistant" />
                        <MessageContent>
                          <Shimmer as="p" duration={1.5}>Thinking…</Shimmer>
                        </MessageContent>
                      </div>
                    </Message>
                  </motion.div>
                )}

                {/* Three-dot streaming indicator */}
                {isStreaming && messages.at(-1)?.role === "assistant" && (
                  <div className="ml-10 mt-1">
                    <StreamingDots />
                  </div>
                )}
              </ConversationContent>

              <ConversationScrollButton />
            </Conversation>
          </div>

          {/* Suggestion chips — empty state only */}
          {messages.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="mt-3 px-1"
            >
              <Suggestions>
                {STARTER_SUGGESTIONS.map((s) => (
                  <Suggestion key={s} suggestion={s} onClick={handleSuggestion} />
                ))}
              </Suggestions>
            </motion.div>
          )}

          {/* Rate-limit banner with countdown */}
          <AnimatePresence>
            {isRateLimit && rateLimitSecondsLeft !== null && (
              <RateLimitBanner
                secondsLeft={rateLimitSecondsLeft}
                rawMessage={rawRateLimitMsg}
                allExhausted={allModelsExhausted}
              />
            )}
          </AnimatePresence>

          {/* Retry strip */}
          <AnimatePresence>
            {hasError && !isRateLimit && messages.length > 0 && !isBusy && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-2 flex items-center justify-between rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm"
              >
                <span className="font-medium text-red-700">Something went wrong.</span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="gap-1.5 text-red-700 hover:bg-red-100 hover:text-red-800"
                  onClick={handleRetry}
                >
                  <RefreshCwIcon className="size-3.5" />
                  Retry
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Prompt input */}
          <PromptInput onSubmit={handleSubmit} className="mt-3 rounded-xl border border-violet-300 bg-white shadow-sm">
            {!isRateLimit && chatError ? (
              <p className="mb-2 text-sm font-medium text-red-700">
                {chatError}
              </p>
            ) : null}

            <PromptInputBody>
              <PromptInputTextarea
                placeholder="Ask anything about your documents…"
                value={input}
                onChange={(e) => {
                  if (e.target.value.length <= MAX_CHARS) setInput(e.target.value);
                }}
              />
            </PromptInputBody>

            <PromptInputFooter>
              <PromptInputTools />

              <div className="flex items-center gap-3">
                {/* Keyboard shortcut hint — desktop only */}
                <span className="hidden text-[10px] font-medium text-violet-400 lg:block">
                  Ctrl+Enter to send
                </span>

                {/* Character counter */}
                <span
                  className={`text-[10px] tabular-nums font-medium transition-colors ${
                    charsNearLimit ? "text-red-600" : "text-violet-400"
                  }`}
                >
                  {charsLeft.toLocaleString()}
                </span>

                {/* Stop button while streaming */}
                {isStreaming && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          size="icon"
                          variant="outline"
                          className="size-8 shrink-0 border-violet-300 bg-violet-50 text-violet-700 hover:bg-violet-100"
                          onClick={handleStop}
                          aria-label="Stop generation"
                        >
                          <SquareIcon className="size-3.5 fill-current" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Stop generation</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}

                <PromptInputSubmit disabled={!input.trim() || isBusy || isRateLimited} status={displayStatus as "ready" | "submitted" | "streaming" | "error"} />
              </div>
            </PromptInputFooter>
          </PromptInput>
        </Card>
        </div>
    </div>
  );
}
