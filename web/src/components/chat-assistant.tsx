'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  CornerDownLeft,
  Loader2,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { ChatMessage, ChatResponse } from '@/types';
import { callApi } from '@/hooks/use-api';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const DEFAULT_FAQ_PROMPTS = [
  'How do I book a train ticket?',
  'Can I pick my coach and seat?',
  'What is the difference between Snigdha and Shovan Chair?',
  'Which trains travel between Dhaka and Chattogram?',
  'What payment methods are accepted?',
  'How does ticket cancellation and refund work?',
];

let messageCounter = 0;
function nextMessageId(prefix: string): string {
  messageCounter += 1;
  return `${prefix}-${Date.now()}-${messageCounter}`;
}

function formattedNow(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function openRailBondhuChat(prompt?: string) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('open-railbondhu-chat', { detail: { prompt } }));
  }
}

export function ChatAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [faqSuggestions, setFaqSuggestions] = useState<string[]>(DEFAULT_FAQ_PROMPTS);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const handleSendRef = useRef<(prompt?: string) => void>(() => {});

  // Fetch FAQ suggestions on mount
  useEffect(() => {
    let active = true;
    callApi<string[]>('/chat/faq')
      .then((res) => {
        if (active && res.data && res.data.length > 0) {
          setFaqSuggestions(res.data);
        }
      })
      .catch(() => {
        // Fallback to default FAQ list
      });
    return () => {
      active = false;
    };
  }, []);

  // Auto-scroll to bottom on messages change
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  // Listen for programmatic open events from elsewhere on the platform (e.g. FAQ buttons)
  useEffect(() => {
    function handleOpenEvent(e: Event) {
      const custom = e as CustomEvent<{ prompt?: string }>;
      setIsOpen(true);
      if (custom.detail?.prompt) {
        setTimeout(() => {
          handleSendRef.current(custom.detail?.prompt);
        }, 120);
      }
    }
    window.addEventListener('open-railbondhu-chat', handleOpenEvent);
    return () => window.removeEventListener('open-railbondhu-chat', handleOpenEvent);
  }, []);

  async function handleSend(textToSend?: string) {
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: nextMessageId('u'),
      role: 'user',
      text,
      createdAt: formattedNow(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // Build history for context
      const historyPayload = messages.slice(-6).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const res = await callApi<ChatResponse>('/chat', {
        method: 'POST',
        body: {
          message: text,
          previousInteractionId: interactionId ?? undefined,
          history: historyPayload,
        },
      });

      if (res.data?.interactionId) {
        setInteractionId(res.data.interactionId);
      }

      const aiMsg: ChatMessage = {
        id: nextMessageId('ai'),
        role: 'assistant',
        text: res.data?.reply || 'I could not generate an answer right now. Please try again.',
        createdAt: formattedNow(),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Could not reach RailBondhu AI assistant.';
      const fallbackMsg: ChatMessage = {
        id: nextMessageId('err'),
        role: 'assistant',
        text: `⚠️ ${errMsg} Please check your connection or try again shortly.`,
        createdAt: formattedNow(),
        isError: true,
      };
      setMessages((prev) => [...prev, fallbackMsg]);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  }

  // Keep ref up to date outside of render
  useEffect(() => {
    handleSendRef.current = handleSend;
  });

  function handleClearChat() {
    setMessages([]);
    setInteractionId(null);
    toast.info('Chat history cleared.');
  }

  function handleCopy(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <>
      {/* Floating Trigger Button */}
      <div className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={cn(
            'group relative flex items-center gap-2.5 rounded-full px-4 py-3 text-white shadow-xl transition-all duration-300 cursor-pointer select-none',
            'bg-gradient-to-r from-primary to-[#0c4a34] hover:from-primary/90 hover:to-[#093928] hover:shadow-2xl hover:scale-105 active:scale-95',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
            isOpen && 'ring-2 ring-primary ring-offset-2',
          )}
          aria-label={isOpen ? 'Close RailBondhu AI Assistant' : 'Open RailBondhu AI Assistant'}
          aria-expanded={isOpen}
        >
          <span className="relative flex size-6 items-center justify-center">
            {isOpen ? (
              <X className="size-5 transition-transform duration-200" />
            ) : (
              <>
                <Sparkles className="size-5 text-accent-brand animate-pulse" />
                <span className="absolute -top-1 -right-1 flex size-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-brand opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-accent-brand" />
                </span>
              </>
            )}
          </span>
          <span className="font-heading text-sm font-semibold tracking-tight">
            {isOpen ? 'Close Chat' : 'RailBondhu AI'}
          </span>
          {!isOpen && (
            <Badge
              variant="secondary"
              className="hidden lg:inline-flex bg-white/20 text-white text-[10px] px-1.5 py-0 font-medium hover:bg-white/20 border-0"
            >
              24/7 Support
            </Badge>
          )}
        </button>
      </div>

      {/* Floating Chat Modal */}
      {isOpen && (
        <Card
          className={cn(
            'fixed z-50 flex flex-col overflow-hidden border shadow-2xl bg-card transition-all duration-200',
            // Mobile: Full screen or bottom sheet
            'inset-x-3 bottom-20 top-20 sm:inset-auto sm:bottom-22 sm:right-6 sm:w-[430px] sm:h-[620px] sm:max-h-[85vh] rounded-2xl',
            'animate-in fade-in zoom-in-95 duration-200',
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b bg-primary px-4 py-3.5 text-primary-foreground">
            <div className="flex items-center gap-2.5">
              <div className="relative flex size-9 items-center justify-center rounded-xl bg-white/15 text-white shadow-xs">
                <Bot className="size-5 text-accent-brand" />
                <span className="absolute -bottom-0.5 -right-0.5 flex size-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-brand opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-accent-brand" />
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-heading text-sm font-bold leading-none tracking-tight">
                    RailBondhu AI Assistant
                  </h3>
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-[11px] text-white/80">
                  <span className="size-1.5 rounded-full bg-accent-brand" />
                  Online · 24/7 Platform Assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-white">
              {messages.length > 0 && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={handleClearChat}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                  className="size-7 text-white/80 hover:bg-white/20 hover:text-white"
                >
                  <RotateCcw className="size-3.5" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => setIsOpen(false)}
                title="Minimize chat"
                aria-label="Minimize chat"
                className="size-7 text-white/80 hover:bg-white/20 hover:text-white"
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>

          {/* Messages List Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-muted/20">
            {/* Welcome message if no chat history */}
            {messages.length === 0 && (
              <div className="space-y-4 py-2">
                <div className="flex gap-3 items-start">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Bot className="size-4.5" />
                  </div>
                  <div className="space-y-2 rounded-2xl rounded-tl-xs border bg-card p-3.5 text-xs text-foreground shadow-2xs">
                    <p className="font-semibold text-sm text-primary flex items-center gap-1.5">
                      <span>Assalamu Alaikum! 👋</span>
                    </p>
                    <p className="text-muted-foreground leading-relaxed">
                      I&apos;m your <strong>RailBondhu AI assistant</strong>. I can help you with:
                    </p>
                    <ul className="space-y-1 text-muted-foreground list-disc list-inside">
                      <li>Searching train schedules & routes</li>
                      <li>Choosing your coach & picking seats</li>
                      <li>Fares, AC classes & berth amenities</li>
                      <li>Payment methods (bKash, Nagad, Cards)</li>
                      <li>Ticket cancellation, PNR & refund rules</li>
                    </ul>
                    <p className="text-[11px] text-muted-foreground/80 italic pt-1">
                      You can ask in English or বাংলা (Bengali).
                    </p>
                  </div>
                </div>

                {/* FAQ suggestion pills */}
                <div className="space-y-2 pt-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <MessageCircleQuestion className="size-3 text-primary" />
                    Popular questions
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {faqSuggestions.slice(0, 5).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handleSend(q)}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-card px-3 py-2 text-left text-xs font-medium text-foreground transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary cursor-pointer group shadow-2xs"
                      >
                        <span className="line-clamp-1">{q}</span>
                        <CornerDownLeft className="size-3 text-muted-foreground/60 group-hover:text-primary transition-colors shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Chat conversation messages */}
            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={m.id}
                  data-role={m.role}
                  className={cn('flex items-end gap-2', isUser ? 'justify-end' : 'justify-start')}
                >
                  {!isUser && (
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary mb-1">
                      <Bot className="size-4" />
                    </div>
                  )}

                  <div className={cn('group relative max-w-[85%]', isUser ? 'items-end' : 'items-start')}>
                    <div
                      className={cn(
                        'rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs leading-relaxed',
                        isUser
                          ? 'bg-primary text-primary-foreground rounded-tr-xs font-medium'
                          : m.isError
                            ? 'bg-destructive/10 text-destructive border border-destructive/20 rounded-tl-xs'
                            : 'bg-card text-foreground border border-border rounded-tl-xs',
                      )}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{m.text}</p>
                      ) : (
                        <RenderMarkdown content={m.text} />
                      )}
                    </div>

                    <div
                      className={cn(
                        'mt-1 flex items-center gap-1.5 px-1 text-[10px] text-muted-foreground',
                        isUser ? 'justify-end' : 'justify-start',
                      )}
                    >
                      <span>{m.createdAt}</span>
                      {!isUser && !m.isError && (
                        <button
                          type="button"
                          onClick={() => handleCopy(m.text, m.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-foreground cursor-pointer flex items-center gap-0.5 ml-1"
                          title="Copy reply"
                        >
                          {copiedId === m.id ? (
                            <Check className="size-2.5 text-primary" />
                          ) : (
                            <Copy className="size-2.5" />
                          )}
                          <span>{copiedId === m.id ? 'Copied' : 'Copy'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {isUser && (
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground mb-1">
                      <User className="size-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Loading Indicator */}
            {loading && (
              <div className="flex items-start gap-2.5">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Bot className="size-4" />
                </div>
                <div className="flex items-center gap-2 rounded-2xl rounded-tl-xs border border-border bg-card px-4 py-3 text-xs text-muted-foreground shadow-2xs">
                  <span className="flex gap-1">
                    <span className="size-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                    <span className="size-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                    <span className="size-1.5 rounded-full bg-primary animate-bounce" />
                  </span>
                  <span className="text-[11px] font-medium text-foreground/80">
                    RailBondhu AI is thinking…
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input & Footer Controls */}
          <div className="border-t bg-card p-3 space-y-2">
            {/* Quick suggestions when history exists */}
            {messages.length > 0 && !loading && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-[11px]">
                <span className="text-muted-foreground shrink-0 text-[10px]">Suggestions:</span>
                {faqSuggestions.slice(0, 3).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="shrink-0 rounded-lg border border-border bg-muted/40 px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-end gap-2"
            >
              <div className="relative flex-1">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  rows={1}
                  maxLength={500}
                  placeholder="Ask about trains, tickets, coach seats..."
                  disabled={loading}
                  className="w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:opacity-50"
                  style={{ minHeight: '42px', maxHeight: '100px' }}
                />
              </div>

              <Button
                type="submit"
                size="icon"
                disabled={!input.trim() || loading}
                className="size-10 shrink-0 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer"
                aria-label="Send message"
              >
                {loading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              </Button>
            </form>

            <div className="flex items-center justify-between text-[10px] text-muted-foreground px-1">
              <span>Enter to send · Shift+Enter for new line</span>
              <span>{input.length}/500</span>
            </div>
          </div>
        </Card>
      )}
    </>
  );
}

/**
 * Lightweight, safe Markdown renderer for chat responses.
 * Formats bold, bullet points, numbers, badges, and line breaks cleanly.
 */
function RenderMarkdown({ content }: { content: string }) {
  const lines = content.split('\n');

  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-foreground">
      {lines.map((line, index) => {
        const trimmed = line.trim();

        if (!trimmed) {
          return <div key={index} className="h-1.5" />;
        }

        // Bullet point: * or -
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
          const itemText = trimmed.replace(/^(\*|-|•)\s+/, '');
          return (
            <div key={index} className="flex items-start gap-1.5 pl-1">
              <span className="size-1 rounded-full bg-primary mt-1.5 shrink-0" />
              <span>{renderInline(itemText)}</span>
            </div>
          );
        }

        // Numbered list item: e.g. 1.
        const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
        if (numMatch) {
          return (
            <div key={index} className="flex items-start gap-1.5 pl-1">
              <span className="font-semibold text-primary shrink-0 tabular-nums">{numMatch[1]}.</span>
              <span>{renderInline(numMatch[2])}</span>
            </div>
          );
        }

        // Standard paragraph line
        return <p key={index}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

/**
 * Parses bold **text**, `code`, and highlights within inline text.
 */
function renderInline(text: string) {
  // Split tokens by **bold** and `code`
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);

  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const boldContent = part.slice(2, -2);
      return (
        <strong key={i} className="font-semibold text-foreground">
          {boldContent}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      const codeContent = part.slice(1, -1);
      return (
        <code
          key={i}
          className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary"
        >
          {codeContent}
        </code>
      );
    }
    return part;
  });
}
