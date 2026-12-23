"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ASSISTANT_FALLBACK_ERROR,
  ASSISTANT_GREETING,
  ASSISTANT_MAX_MESSAGE_LENGTH,
  ASSISTANT_QUICK_PROMPTS,
  requestAssistantReply,
} from "@/lib/assistant";

const GREETING_ID = "greeting";

const createGreeting = () => ({
  id: GREETING_ID,
  role: "assistant",
  content: ASSISTANT_GREETING,
  greeting: true,
});

let messageSequence = 0;
const nextMessageId = () => {
  messageSequence += 1;
  return `assistant-msg-${Date.now()}-${messageSequence}`;
};

const RobotIcon = ({ className = "h-5 w-5" }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 6V3.5" />
    <circle cx="12" cy="2.6" r="0.9" fill="currentColor" stroke="none" />
    <rect x="4" y="6" width="16" height="12" rx="4" />
    <path d="M2.5 11v2M21.5 11v2" />
    <circle cx="9" cy="12" r="1.15" fill="currentColor" stroke="none" />
    <circle cx="15" cy="12" r="1.15" fill="currentColor" stroke="none" />
    <path d="M9.5 15.2c.8.6 1.6.9 2.5.9s1.7-.3 2.5-.9" />
  </svg>
);

const CloseIcon = () => (
  <svg
    className="h-5 w-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

const SendIcon = () => (
  <svg
    className="h-5 w-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M21.5 2.5 10.8 13.2" />
    <path d="M21.5 2.5 14.8 21.5l-4-8.3-8.3-4 19-6.7Z" />
  </svg>
);

const RefreshIcon = () => (
  <svg
    className="h-4 w-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 12a9 9 0 0 1 15.3-6.4L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-15.3 6.4L3 16" />
    <path d="M3 21v-5h5" />
  </svg>
);

const AlertIcon = () => (
  <svg
    className="h-4 w-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 9v4M12 17h.01" />
    <path d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
  </svg>
);

const AssistantBubble = ({ children }) => (
  <div className="flex items-start gap-2.5">
    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
      <RobotIcon className="h-4 w-4" />
    </span>
    <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-2.5 text-sm leading-relaxed text-slate-700 shadow-sm">
      {children}
    </div>
  </div>
);

// Shared chat experience used by the fixed "Ask GreenBasket" panel and the
// full-page /assistant route. The conversation lives in component state only;
// each request sends the recent turns to /api/assistant, which keeps Gemini
// stateless (store: false).
const AssistantChat = ({ variant = "floating", onClose, className = "" }) => {
  const isPage = variant === "page";
  const inputId = useId();
  const [messages, setMessages] = useState(() => [createGreeting()]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [failedHistory, setFailedHistory] = useState(null);

  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  // Abort an in-flight reply if the component unmounts.
  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    []
  );

  // Keep the newest message or typing indicator in view. The extra animation
  // frame catches layouts that change right after paint (for example when the
  // typing indicator is replaced by the reply).
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return undefined;

    const scrollToBottom = () => {
      node.scrollTop = node.scrollHeight;
    };

    scrollToBottom();
    const frame = requestAnimationFrame(scrollToBottom);
    return () => cancelAnimationFrame(frame);
  }, [messages, isSending, error]);

  const runAssistant = async (history) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsSending(true);

    try {
      const reply = await requestAssistantReply(history, {
        signal: controller.signal,
      });

      if (!controller.signal.aborted) {
        setMessages((previous) => [
          ...previous,
          { id: nextMessageId(), role: "assistant", content: reply },
        ]);
      }
    } catch (requestError) {
      if (
        !controller.signal.aborted &&
        requestError?.name !== "AbortError"
      ) {
        setError(requestError?.message || ASSISTANT_FALLBACK_ERROR);
        setFailedHistory(history);
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsSending(false);
      }
    }
  };

  const submitMessage = (rawText) => {
    if (isSending) return;

    const content = String(rawText ?? "").trim();
    if (!content) return;

    if (content.length > ASSISTANT_MAX_MESSAGE_LENGTH) {
      setError(
        `Please keep messages under ${ASSISTANT_MAX_MESSAGE_LENGTH} characters.`
      );
      return;
    }

    const userMessage = { id: nextMessageId(), role: "user", content };
    const history = [...messages, userMessage]
      .filter((message) => !message.greeting)
      .map((message) => ({ role: message.role, content: message.content }));

    setMessages((previous) => [...previous, userMessage]);
    setInput("");
    setError("");
    setFailedHistory(null);
    runAssistant(history);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    submitMessage(input);
  };

  const handleRetry = () => {
    if (!failedHistory || isSending) return;
    const history = failedHistory.map((message) => ({ ...message }));
    setError("");
    setFailedHistory(null);
    runAssistant(history);
  };

  const handleReset = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsSending(false);
    setError("");
    setFailedHistory(null);
    setInput("");
    setMessages([createGreeting()]);
    if (isPage) inputRef.current?.focus();
  };

  return (
    <div className={`flex h-full min-h-0 flex-col overflow-hidden bg-white ${className}`}>
      {/* Emerald header */}
      <header className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-emerald-700 via-emerald-600 to-emerald-500 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25">
            <RobotIcon className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold leading-tight text-white">
              GreenBasket AI Assistant
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-emerald-50/90">
              Grocery &amp; Meal Advisor
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {isPage && messages.length > 1 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              aria-label="Start a new chat"
            >
              <RefreshIcon />
              <span className="hidden sm:inline">New chat</span>
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close assistant"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white/90 transition-colors hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <CloseIcon />
            </button>
          )}
        </div>
      </header>

      {/* Conversation */}
      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-label="Assistant conversation"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[#f6faf8] px-4 py-4 sm:px-5"
      >
        {messages.map((message) =>
          message.role === "user" ? (
            <div key={message.id} className="flex justify-end">
              <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-emerald-600 px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm shadow-emerald-600/20">
                {message.content}
              </div>
            </div>
          ) : (
            <AssistantBubble key={message.id}>{message.content}</AssistantBubble>
          )
        )}

        {isSending && (
          <div className="flex items-start gap-2.5" role="status">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <RobotIcon className="h-4 w-4" />
            </span>
            <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3 shadow-sm">
              <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.3s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.15s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-500" />
              <span className="sr-only">Assistant is typing...</span>
            </div>
          </div>
        )}

        {error && !isSending && (
          <div className="flex items-start gap-2.5" role="alert">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertIcon />
            </span>
            <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-relaxed text-rose-700">
              <p>{error}</p>
              {failedHistory && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-rose-700 shadow-sm ring-1 ring-rose-200 transition-colors hover:bg-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                >
                  <RefreshIcon />
                  Try again
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Quick prompts + composer */}
      <div className="shrink-0 border-t border-slate-100 bg-white">
        <div className="flex flex-wrap gap-1.5 px-4 pb-1 pt-3 sm:px-5">
          {ASSISTANT_QUICK_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={isSending}
              onClick={() => submitMessage(item.prompt)}
              className="shrink-0 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:border-emerald-300 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1"
            >
              {item.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 px-4 pb-4 pt-2 sm:px-5"
        >
          <label htmlFor={inputId} className="sr-only">
            Ask about groceries, meals...
          </label>
          <input
            ref={inputRef}
            id={inputId}
            name="assistant-message"
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about groceries, meals..."
            maxLength={ASSISTANT_MAX_MESSAGE_LENGTH}
            autoComplete="off"
            enterKeyHint="send"
            className="h-11 min-w-0 flex-1 rounded-2xl border border-transparent bg-slate-100 px-4 text-base text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white focus:ring-2 focus:ring-emerald-100 sm:text-[15px]"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-600/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            <SendIcon />
          </button>
        </form>
      </div>
    </div>
  );
};

export default AssistantChat;
