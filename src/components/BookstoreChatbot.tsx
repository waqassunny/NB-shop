import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Send,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import type { BookItem } from '../types/books';

interface ChatMatchedBook {
  id: string;
  title: string;
  author: string;
  pricePkr: number;
  category: string;
  availability: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  matchedBooks?: ChatMatchedBook[];
  isError?: boolean;
  isStreaming?: boolean;
  retryText?: string;
}

interface BookstoreChatbotProps {
  open: boolean;
  onToggleOpen: (nextOpen: boolean) => void;
  onInspectBook: (book: BookItem) => void;
  onAddToCart: (book: BookItem) => void;
  onOpenBulkQuote: () => void;
}

const WHATSAPP_DISPLAY = '+92 341 2170973';
const WHATSAPP_URL = 'https://wa.me/923412170973';

const STARTER_PROMPTS = [
  'Cambridge O Level books & prices?',
  'Popular Urdu novels & prices?',
  'BSN Nursing & Medical books?',
  'Delivery charges & international COD?',
  'Bulk discount for schools?',
];

const INITIAL_MESSAGE: ChatMessage = {
  id: 'msg-welcome',
  role: 'assistant',
  text: 'Assalam-o-Alaikum! Welcome to **Naimal Book Shop**. Ask me for any book, PKR price, ISBN, Cambridge O & A Level edition, Urdu novels, Medical/Nursing, delivery & international orders, or bulk school quotes.',
};

function isSafeHref(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:')
  );
}

/**
 * Safe inline formatter supporting **bold**, *italic*, [label](url),
 * bare https://wa.me/... links, WhatsApp numbers, and email addresses.
 */
function renderInlineFormatted(text: string, isUser: boolean): React.ReactNode[] {
  const linkClass = isUser
    ? 'underline font-semibold text-gold-300 hover:text-white'
    : 'underline font-semibold text-royal-700 hover:text-navy-900';

  const tokenRegex =
    /(\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s)]+|\+92[\s-]?341[\s-]?2170973|\+3412170973|naimalenterprices2026@gmail\.com)/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${match.index}-${token.length}`;

    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      nodes.push(
        <strong key={key} className="font-bold">
          {renderInlineFormatted(token.slice(2, -2), isUser)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[') && token.includes('](') && token.endsWith(')')) {
      const splitIdx = token.indexOf('](');
      const label = token.slice(1, splitIdx);
      const href = token.slice(splitIdx + 2, -1);
      if (isSafeHref(href)) {
        nodes.push(
          <a
            key={key}
            href={href}
            target={href.startsWith('http') ? '_blank' : undefined}
            rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
            className={linkClass}
          >
            {label}
          </a>
        );
      } else {
        nodes.push(label);
      }
    } else if (token.startsWith('http://') || token.startsWith('https://')) {
      const cleanUrl = token.replace(/[.,;!?]+$/, '');
      const trailing = token.slice(cleanUrl.length);
      nodes.push(
        <React.Fragment key={key}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${linkClass} break-all`}
          >
            {cleanUrl.includes('wa.me/923412170973') ? 'WhatsApp Us' : cleanUrl}
          </a>
          {trailing}
        </React.Fragment>
      );
    } else if (token.includes('3412170973') || token.includes('341 2170973') || token.includes('341-2170973')) {
      nodes.push(
        <a
          key={key}
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          {WHATSAPP_DISPLAY}
        </a>
      );
    } else if (token === 'naimalenterprices2026@gmail.com') {
      nodes.push(
        <a key={key} href={`mailto:${token}`} className={linkClass}>
          {token}
        </a>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function FormattedMessageBody({ text, isUser }: { text: string; isUser: boolean }) {
  const lines = text.split('\n');

  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, lineIdx) => {
        const trimmedLine = rawLine.trim();
        if (!trimmedLine) {
          return <div key={lineIdx} className="h-1" />;
        }

        const headingMatch = trimmedLine.match(/^#{1,3}\s+(.+)$/);
        if (headingMatch) {
          return (
            <p
              key={lineIdx}
              className={`font-bold text-[13px] pt-0.5 ${isUser ? 'text-white' : 'text-navy-900'}`}
            >
              {renderInlineFormatted(headingMatch[1], isUser)}
            </p>
          );
        }

        const bulletMatch = trimmedLine.match(/^(?:[*\-•])\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={lineIdx} className="pl-1.5 flex items-start gap-2">
              <span
                className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                  isUser ? 'bg-gold-300' : 'bg-royal-600'
                }`}
                aria-hidden="true"
              />
              <span className="flex-1 min-w-0">
                {renderInlineFormatted(bulletMatch[1], isUser)}
              </span>
            </div>
          );
        }

        const numberedMatch = trimmedLine.match(/^(\d+)\.\s+(.+)$/);
        if (numberedMatch) {
          return (
            <div key={lineIdx} className="pl-1 flex items-start gap-1.5">
              <span
                className={`font-bold shrink-0 ${isUser ? 'text-gold-300' : 'text-royal-700'}`}
              >
                {numberedMatch[1]}.
              </span>
              <span className="flex-1 min-w-0">
                {renderInlineFormatted(numberedMatch[2], isUser)}
              </span>
            </div>
          );
        }

        return (
          <p key={lineIdx} className="leading-relaxed">
            {renderInlineFormatted(trimmedLine, isUser)}
          </p>
        );
      })}
    </div>
  );
}

export function BookstoreChatbot({
  open,
  onToggleOpen,
  onInspectBook,
  onAddToCart,
  onOpenBulkQuote,
}: BookstoreChatbotProps) {
  const { allItems } = useCatalog();
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [hasFirstToken, setHasFirstToken] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      activeAbortRef.current?.abort();
    };
  }, []);

  const lastMessageText = messages[messages.length - 1]?.text ?? '';

  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: isSending ? 'auto' : 'smooth' });
    }
  }, [open, messages.length, lastMessageText, isSending]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 80);
    }
  }, [open]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyForServer = messages
      .filter((m) => m.id !== 'msg-welcome' && !m.isError && !m.isStreaming && m.text.trim())
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    const botMsgId = `bot-${Date.now()}`;

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);
    setHasFirstToken(false);

    const controller = new AbortController();
    activeAbortRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 20_000);

    const setBotError = (errorText: string) => {
      setMessages((prev) => {
        const exists = prev.some((m) => m.id === botMsgId);
        const errorMsg: ChatMessage = {
          id: botMsgId,
          role: 'assistant',
          text: errorText,
          isError: true,
          isStreaming: false,
          retryText: trimmed,
        };
        if (exists) {
          return prev.map((m) => (m.id === botMsgId ? errorMsg : m));
        }
        return [...prev, errorMsg];
      });
    };

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          history: historyForServer,
          stream: true,
        }),
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();

      // SSE streaming path
      if (response.ok && contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        let receivedDone = false;
        let receivedError = false;
        let matchedBooks: ChatMatchedBook[] | undefined;

        const appendDelta = (chunk: string) => {
          if (!chunk) return;
          accumulated += chunk;
          setHasFirstToken(true);
          setMessages((prev) => {
            const exists = prev.some((m) => m.id === botMsgId);
            if (!exists) {
              return [
                ...prev,
                {
                  id: botMsgId,
                  role: 'assistant',
                  text: accumulated,
                  isStreaming: true,
                },
              ];
            }
            return prev.map((m) =>
              m.id === botMsgId ? { ...m, text: accumulated, isStreaming: true } : m
            );
          });
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let sepIdx: number;
          while ((sepIdx = buffer.indexOf('\n\n')) !== -1) {
            const rawEvent = buffer.slice(0, sepIdx);
            buffer = buffer.slice(sepIdx + 2);

            let eventType = 'message';
            const dataLines: string[] = [];
            for (const line of rawEvent.split('\n')) {
              if (line.startsWith('event:')) {
                eventType = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataLines.push(line.slice(5).trim());
              }
            }
            const dataStr = dataLines.join('\n');
            if (!dataStr) continue;

            try {
              const payload = JSON.parse(dataStr) as {
                text?: string;
                reply?: string;
                matchedBooks?: ChatMatchedBook[];
                error?: string;
              };
              if (eventType === 'delta' && typeof payload.text === 'string') {
                appendDelta(payload.text);
              } else if (eventType === 'done') {
                receivedDone = true;
                if (typeof payload.reply === 'string' && payload.reply.trim()) {
                  accumulated = payload.reply;
                }
                if (Array.isArray(payload.matchedBooks)) {
                  matchedBooks = payload.matchedBooks;
                }
              } else if (eventType === 'error') {
                receivedError = true;
                setBotError(
                  payload.error ||
                    `Unable to respond right now. Please try again or WhatsApp ${WHATSAPP_DISPLAY}.`
                );
              }
            } catch {
              // Ignore malformed SSE chunk
            }
          }
        }

        if (!receivedError) {
          if (accumulated.trim()) {
            setHasFirstToken(true);
            setMessages((prev) => {
              const exists = prev.some((m) => m.id === botMsgId);
              const finalMsg: ChatMessage = {
                id: botMsgId,
                role: 'assistant',
                text: accumulated.trim(),
                matchedBooks: matchedBooks && matchedBooks.length > 0 ? matchedBooks : undefined,
                isStreaming: false,
              };
              if (exists) {
                return prev.map((m) => (m.id === botMsgId ? finalMsg : m));
              }
              return [...prev, finalMsg];
            });
          } else if (!receivedDone) {
            setBotError(
              `Unable to get a response right now. Please try again or WhatsApp ${WHATSAPP_DISPLAY}.`
            );
          }
        }
        return;
      }

      // JSON fallback path
      const rawResponseText = await response.text();
      let data: {
        reply?: string;
        matchedBooks?: ChatMatchedBook[];
        error?: string;
      } = {};
      if (rawResponseText) {
        try {
          data = JSON.parse(rawResponseText) as typeof data;
        } catch {
          data = {};
        }
      }

      if (!response.ok || !data.reply) {
        setBotError(
          data.error ||
            `Unable to get a response right now. Please try again or WhatsApp ${WHATSAPP_DISPLAY}.`
        );
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: botMsgId,
          role: 'assistant',
          text: data.reply || '',
          matchedBooks: Array.isArray(data.matchedBooks) ? data.matchedBooks : undefined,
        },
      ]);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError' && !timedOut) {
        return;
      }
      setBotError(
        timedOut
          ? `The book assistant took too long to respond. Please tap retry or WhatsApp ${WHATSAPP_DISPLAY}.`
          : 'Network error while connecting to the book assistant. Please check your connection and try again.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      if (activeAbortRef.current === controller) {
        activeAbortRef.current = null;
      }
      setIsSending(false);
      setHasFirstToken(false);
    }
  };

  const handleResetChat = () => {
    activeAbortRef.current?.abort();
    activeAbortRef.current = null;
    setIsSending(false);
    setHasFirstToken(false);
    setMessages([INITIAL_MESSAGE]);
    setInput('');
  };

  const lookupCatalogBook = (id: string): BookItem | undefined =>
    allItems.find((item) => item.id === id);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Expanded Chat Window */}
      {open && (
        <section
          aria-label="Naimal AI Book Assistant"
          className="w-[calc(100vw-2rem)] sm:w-[410px] h-[560px] max-h-[82vh] bg-surface-elevated rounded-2xl border border-blue-200 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-navy-900 via-royal-700 to-royal-600 text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-9 h-9 rounded-xl bg-white p-0.5 border border-white/25 shrink-0 flex items-center justify-center">
                <img
                  src="/assets/aistudio/NE_Logo_e93a059e.webp"
                  alt="Naimal Book Shop"
                  width={36}
                  height={36}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-contain rounded-lg"
                />
                <span
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-navy-900"
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-bold tracking-tight truncate">
                    Naimal AI Book Assistant
                  </h2>
                  <Sparkles className="w-3.5 h-3.5 text-gold-400 shrink-0" aria-hidden="true" />
                </div>
                <p className="text-[11px] text-blue-100 truncate">
                  Instant Replies · Live PKR Catalog · Worldwide Support
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                title="Start new conversation"
                aria-label="Reset conversation"
                className="p-2 rounded-lg text-blue-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onToggleOpen(false)}
                title="Close chat"
                aria-label="Close AI Book Assistant"
                className="p-2 rounded-lg text-blue-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-surface-canvas/70">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-xs ${
                    msg.role === 'user'
                      ? 'bg-royal-700 text-white rounded-br-sm'
                      : msg.isError
                      ? 'bg-rose-50 text-rose-900 border border-rose-200 rounded-bl-sm'
                      : 'bg-white text-ink-950 border border-blue-100 rounded-bl-sm'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="flex items-center justify-between gap-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-royal-700">
                      <span className="inline-flex items-center gap-1.5">
                        <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Bookshop Assistant</span>
                      </span>
                    </div>
                  )}

                  <FormattedMessageBody text={msg.text} isUser={msg.role === 'user'} />

                  {msg.isStreaming && (
                    <span
                      className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-royal-600 animate-pulse rounded-[1px]"
                      aria-hidden="true"
                    />
                  )}

                  {msg.isError && msg.retryText && !isSending && (
                    <button
                      type="button"
                      onClick={() => void sendMessage(msg.retryText || '')}
                      className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" aria-hidden="true" />
                      <span>Retry</span>
                    </button>
                  )}
                </div>

                {/* Clickable Catalog Recommendations */}
                {msg.matchedBooks && msg.matchedBooks.length > 0 && (
                  <div className="mt-2 w-full max-w-[94%] space-y-2">
                    {msg.matchedBooks.map((item) => {
                      const catalogBook = lookupCatalogBook(item.id);
                      if (!catalogBook) return null;
                      const inStock = catalogBook.availability !== 'On Order';
                      return (
                        <div
                          key={item.id}
                          className="bg-white border border-blue-200/80 hover:border-royal-500 transition-colors rounded-xl p-2.5 shadow-xs flex items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-ink-950 truncate">
                              {catalogBook.title}
                            </p>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate mt-0.5">
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  inStock ? 'bg-emerald-500' : 'bg-amber-500'
                                }`}
                                aria-hidden="true"
                              />
                              <span className="truncate">{catalogBook.author}</span>
                              <span>·</span>
                              <span className="font-mono font-bold text-royal-700 shrink-0">
                                Rs. {catalogBook.pricePkr.toLocaleString()}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onInspectBook(catalogBook)}
                              title="Inspect book details"
                              className="px-2 py-1.5 rounded-lg bg-surface-soft hover:bg-blue-100 text-ink-950 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <BookOpen className="w-3 h-3 text-royal-700" aria-hidden="true" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onAddToCart(catalogBook)}
                              title="Add to bag"
                              className="px-2 py-1.5 rounded-lg bg-gold-400 hover:bg-gold-500 text-ink-950 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <ShoppingBag className="w-3 h-3" aria-hidden="true" />
                              <span>Add</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

            {/* Quick Starter Chips on fresh conversation */}
            {messages.length <= 1 && !isSending && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="text-left text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-white hover:bg-gold-100 text-royal-700 border border-blue-200 transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Show typing dots only before the first streamed token arrives */}
            {isSending && !hasFirstToken && (
              <div className="flex items-start">
                <div className="bg-white border border-blue-100 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2 shadow-xs">
                  <span className="inline-flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-royal-600 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-royal-600 animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-royal-600 animate-bounce [animation-delay:240ms]" />
                  </span>
                  <span>Finding the best answer...</span>
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Quick Utility Bar */}
          <div className="px-3.5 py-2 bg-surface-soft border-t border-blue-100 flex items-center justify-between gap-2 text-[11px] shrink-0">
            <button
              type="button"
              onClick={onOpenBulkQuote}
              className="font-bold text-royal-700 hover:underline cursor-pointer"
            >
              Request Bulk Quotation
            </button>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono font-semibold text-ink-950 hover:text-royal-700 hover:underline"
            >
              WhatsApp: {WHATSAPP_DISPLAY}
            </a>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about any book, price, ISBN, or delivery..."
              aria-label="Ask Naimal AI Book Assistant"
              maxLength={1200}
              disabled={isSending}
              className="flex-1 px-3 py-2 text-xs sm:text-sm bg-surface-canvas border border-slate-200 rounded-xl text-ink-950 placeholder:text-slate-400 focus:outline-none focus:border-royal-600"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-royal-700 hover:bg-navy-900 disabled:opacity-45 text-white transition-colors shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Launcher Pill / Button */}
      <button
        type="button"
        onClick={() => onToggleOpen(!open)}
        aria-expanded={open}
        aria-label={open ? 'Minimize AI Book Assistant' : 'Open AI Book Assistant'}
        className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-r from-navy-900 via-royal-700 to-royal-600 hover:from-ink-950 hover:to-royal-700 text-white shadow-xl border-2 border-gold-400 transition-transform hover:scale-[1.02] cursor-pointer"
      >
        {open ? (
          <>
            <X className="w-5 h-5 text-gold-400" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-bold">Close Chat</span>
          </>
        ) : (
          <>
            <MessageSquareText className="w-5 h-5 text-gold-400" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-bold">AI Book Assistant</span>
          </>
        )}
      </button>
    </div>
  );
}
