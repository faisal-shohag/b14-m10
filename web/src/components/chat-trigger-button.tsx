'use client';

import { Sparkles, MessageCircleQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { openRailBondhuChat } from '@/components/chat-assistant';

interface ChatTriggerButtonProps {
  prompt?: string;
  label?: string;
  variant?: 'default' | 'outline' | 'secondary' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  className?: string;
}

export function ChatTriggerButton({
  prompt,
  label = 'Ask RailBondhu AI',
  variant = 'outline',
  size = 'sm',
  className,
}: ChatTriggerButtonProps) {
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={() => openRailBondhuChat(prompt)}
      className={className}
    >
      <Sparkles className="size-3.5 text-accent-brand shrink-0" />
      <span>{label}</span>
    </Button>
  );
}

export function FaqAiBanner() {
  return (
    <div className="mt-8 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/5 via-primary/10 to-transparent p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-primary/15 p-2.5 text-primary mt-0.5">
            <MessageCircleQuestion className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-heading text-sm font-semibold text-foreground">
                Still have questions?
              </h4>
              <span className="inline-flex items-center rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
                AI Assistant
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              Ask about routes, live seat availability, coach classes, or booking policies. RailBondhu AI is ready 24/7.
            </p>
          </div>
        </div>
        <Button
          type="button"
          onClick={() => openRailBondhuChat()}
          className="shrink-0 bg-primary text-primary-foreground hover:bg-primary/90 font-medium text-xs shadow-sm gap-2"
        >
          <Sparkles className="size-3.5 text-accent-brand" />
          Chat with Assistant
        </Button>
      </div>
    </div>
  );
}
