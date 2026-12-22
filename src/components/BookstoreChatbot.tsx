import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  MessageSquareText,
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
}

interface BookstoreChatbotProps {
  open: boolean;
  onToggleOpen: (nextOpen: boolean) => void;
  onInspectBook: (book: BookItem) => void;
  onAddToCart: (book: BookItem) => void;
  onOpenBulkQuote: () => void;
}

const STARTER_PROMPTS = [
  'Cambridge O Level books & prices?',
  'Books for Children ages 6–10?',
  'Law & Computer Science books?',
  'Bulk order discount for schools?',
];

const INITIAL_MESSAGE: ChatMessage = {
  id: 'msg-welcome',
  role: 'assistant',
  text: 'Assalam-o-Alaikum! Welcome to Naimal Book Shop. Ask me about Cambridge O & A Level editions, Children books, Law, Computer Science, University titles, PKR prices, or institutional bulk orders.',
};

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
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      activeAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 80);
    }
  }, [open, messages.length, isSending]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyForServer = messages
      .filter((m) => m.id !== 'msg-welcome' && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    const controller = new AbortController();
    activeAbortRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 25_000);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          history: historyForServer,
        }),
      });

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
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text:
              data.error ||
              'Unable to get a response right now. Please try again or reach us on WhatsApp +3412170973.',
            isError: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          text: data.reply || '',
          matchedBooks: Array.isArray(data.matchedBooks) ? data.matchedBooks : undefined,
        },
      ]);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError' && !timedOut) {
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: timedOut
            ? 'The book assistant took too long to respond. Please try again or message us on WhatsApp +3412170973.'
            : 'Network error while connecting to the book assistant. Please check your connection and try again.',
          isError: true,
        },
      ]);
    } finally {
      window.clearTimeout(timeoutId);
      if (activeAbortRef.current === controller) {
        activeAbortRef.current = null;
      }
      setIsSending(false);
    }
  };

  const handleResetChat = () => {
    activeAbortRef.current?.abort();
    activeAbortRef.current = null;
    setIsSending(false);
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
          className="w-[calc(100vw-2rem)] sm:w-[400px] h-[540px] max-h-[80vh] bg-surface-elevated rounded-2xl border border-blue-200 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-navy-900 via-royal-700 to-royal-600 text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white p-0.5 border border-white/25 shrink-0 flex items-center justify-center">
                <img
                  src="/assets/aistudio/NE_Logo_e93a059e.webp"
                  alt="Naimal Book Shop"
                  width={36}
                  height={36}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-contain rounded-lg"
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
                  Books · PKR Prices · Cambridge · Bulk Quotes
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
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-xs whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-royal-700 text-white rounded-br-sm'
                      : msg.isError
                      ? 'bg-rose-50 text-rose-800 border border-rose-200 rounded-bl-sm'
                      : 'bg-white text-ink-950 border border-blue-100 rounded-bl-sm'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="flex items-center gap-1.5 mb-1 text-[10px] font-bold uppercase tracking-wider text-royal-700">
                      <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Bookshop Assistant</span>
                    </div>
                  )}
                  <div className="space-y-1">
                    {msg.text.split('\n').map((line, lineIdx) => {
                      const trimmedLine = line.trim();
                      if (!trimmedLine) {
                        return <div key={lineIdx} className="h-1" />;
                      }
                      const isBullet =
                        trimmedLine.startsWith('* ') || trimmedLine.startsWith('- ');
                      const content = isBullet ? trimmedLine.slice(2) : trimmedLine;
                      const segments = content.split(/(\*\*[^*]+\*\*)/g);
                      return (
                        <p key={lineIdx} className={isBullet ? 'pl-2.5 flex gap-1.5' : ''}>
                          {isBullet && <span className="text-royal-600 font-bold">•</span>}
                          <span>
                            {segments.map((seg, segIdx) =>
                              seg.startsWith('**') && seg.endsWith('**') && seg.length > 4 ? (
                                <strong key={segIdx} className="font-bold">
                                  {seg.slice(2, -2)}
                                </strong>
                              ) : (
                                <React.Fragment key={segIdx}>{seg}</React.Fragment>
                              )
                            )}
                          </span>
                        </p>
                      );
                    })}
                  </div>
                </div>

                {/* Clickable Catalog Recommendations */}
                {msg.matchedBooks && msg.matchedBooks.length > 0 && (
                  <div className="mt-2 w-full max-w-[94%] space-y-2">
                    {msg.matchedBooks.map((item) => {
                      const catalogBook = lookupCatalogBook(item.id);
                      if (!catalogBook) return null;
                      return (
                        <div
                          key={item.id}
                          className="bg-white border border-blue-200/80 rounded-xl p-2.5 shadow-xs flex items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-ink-950 truncate">
                              {catalogBook.title}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {catalogBook.author} ·{' '}
                              <span className="font-mono font-bold text-royal-700">
                                Rs. {catalogBook.pricePkr.toLocaleString()}
                              </span>
                            </p>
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

            {isSending && (
              <div className="flex items-start">
                <div className="bg-white border border-blue-100 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-slate-500 flex items-center gap-2 shadow-xs">
                  <span className="inline-flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-royal-600 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-royal-600 animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-royal-600 animate-bounce [animation-delay:240ms]" />
                  </span>
                  <span>Checking Naimal catalog...</span>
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
              href="https://wa.me/923412170973"
              target="_blank"
              rel="noreferrer"
              className="font-mono font-semibold text-ink-950 hover:text-royal-700 hover:underline"
            >
              WhatsApp: +3412170973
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
              placeholder="Ask about any book, price, ISBN, or bulk order..."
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
