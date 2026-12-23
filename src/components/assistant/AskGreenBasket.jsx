"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import AssistantChat from "./AssistantChat";

const PencilIcon = () => (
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
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

// Fixed "Ask GreenBasket" launcher mounted in the root layout so it appears
// on every page. Clicking it opens the chat panel above the button; the
// dedicated /assistant route shows the full-page version instead.
const AskGreenBasket = () => {
  const pathname = usePathname();
  const isAssistantPage =
    pathname === "/assistant" || Boolean(pathname?.startsWith("/assistant/"));

  // Remember which page the panel was opened on, so navigating to another
  // route closes it automatically (and /assistant never shows it).
  const [openPathname, setOpenPathname] = useState(null);
  const [hasOpened, setHasOpened] = useState(false);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const open = openPathname === pathname && !isAssistantPage;

  const close = useCallback(() => {
    setOpenPathname(null);
    triggerRef.current?.focus?.();
  }, []);

  const openWidget = () => {
    setHasOpened(true);
    setOpenPathname(pathname);
  };

  // Escape closes the panel and returns focus to the launcher.
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpenPathname(null);
        triggerRef.current?.focus?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  // Move focus into the dialog once it is visible.
  useEffect(() => {
    if (open && hasOpened) panelRef.current?.focus?.();
  }, [open, hasOpened]);

  if (isAssistantPage) return null;

  return (
    <>
      {hasOpened && (
        <div
          ref={panelRef}
          id="ask-greenbasket-panel"
          role="dialog"
          aria-label="GreenBasket AI Assistant"
          aria-hidden={!open}
          inert={!open}
          tabIndex={-1}
          className={`fixed bottom-[5.5rem] right-4 z-50 h-[min(32rem,calc(100dvh-11.5rem))] min-h-[18rem] w-[min(25rem,calc(100vw-2rem))] origin-bottom-right outline-none transition-all duration-200 ease-out sm:bottom-[6.5rem] sm:right-6 sm:w-[400px] ${
            open
              ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
              : "pointer-events-none translate-y-3 scale-95 opacity-0"
          }`}
        >
          <div className="h-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_60px_-12px_rgba(15,23,42,0.35)]">
            <AssistantChat variant="floating" onClose={close} />
          </div>
        </div>
      )}

      <div className="fixed bottom-5 right-4 z-50 sm:bottom-6 sm:right-6">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => (open ? close() : openWidget())}
          aria-label={
            open
              ? "Close GreenBasket AI Assistant"
              : "Ask GreenBasket AI Assistant"
          }
          aria-expanded={open}
          aria-controls={hasOpened ? "ask-greenbasket-panel" : undefined}
          className="group relative flex items-center gap-2.5 rounded-full bg-slate-900 py-3 pl-5 pr-10 text-sm font-semibold text-white shadow-[0_14px_35px_-8px_rgba(15,23,42,0.55)] ring-1 ring-white/10 transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:py-3.5 sm:pr-11 sm:text-[15px]"
        >
          <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
            {open && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/40" />
            )}
            <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-emerald-400" />
          </span>
          <span className="whitespace-nowrap">Ask GreenBasket</span>
          <span
            aria-hidden="true"
            className="absolute -right-2.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-white bg-slate-200 text-slate-700 shadow-md transition-all duration-200 group-hover:rotate-6 group-hover:bg-emerald-100 group-hover:text-emerald-700"
          >
            <PencilIcon />
          </span>
        </button>
      </div>
    </>
  );
};

export default AskGreenBasket;
