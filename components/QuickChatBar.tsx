'use client';

import { useState } from 'react';
import { Icon } from '@/components/Icon';
import { THEMES } from '@/lib/themes';
import { ChatMessage, ThemeId } from '@/types/game';

interface QuickChatBarProps {
  messages: ChatMessage[];
  themeId: ThemeId;
  onSend: (text: string) => void;
}

const QUICK_PINGS = [
  'Je m’en occupe',
  'Besoin d’aide !',
  'J’ai un bouclier',
  'Bien joué !',
];

export function QuickChatBar({ messages, themeId, onSend }: QuickChatBarProps) {
  const [text, setText] = useState('');
  const theme = THEMES[themeId];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <section
      className="rounded-2xl border p-3"
      style={{
        backgroundColor: theme.colors.surfaceBg,
        borderColor: theme.colors.border,
      }}
    >
      <div className="mb-2 flex items-center gap-1.5 text-xs font-bold" style={{ color: theme.colors.textSecondary }}>
        <Icon name="forum" size={15} />
        <span>Chat d’équipe</span>
      </div>

      {/* Quick tactical pings */}
      <div className="mb-2 flex flex-wrap gap-1.5">
        {QUICK_PINGS.map((ping) => (
          <button
            key={ping}
            type="button"
            onClick={() => onSend(ping)}
            className="rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors"
            style={{
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.surfaceMuted,
              color: theme.colors.textPrimary,
            }}
          >
            {ping}
          </button>
        ))}
      </div>

      {/* Recent messages */}
      {messages.length > 0 && (
        <ul className="mb-2 max-h-24 space-y-1 overflow-y-auto pr-1 text-xs">
          {messages.slice(-6).map((msg) => (
            <li key={msg.id} className="leading-snug">
              <strong style={{ color: msg.senderColor }} className="mr-1.5">
                {msg.senderName}
              </strong>
              <span style={{ color: theme.colors.textPrimary }}>{msg.text}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-1.5">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message rapide à l’équipe..."
          maxLength={120}
          className="flex-1 rounded-xl border px-3 py-1.5 text-xs outline-none"
          style={{
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.pageBg,
            color: theme.colors.textPrimary,
          }}
        />
        <button
          type="submit"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
          style={{ backgroundColor: theme.colors.accent }}
          aria-label="Envoyer"
        >
          <Icon name="send" size={15} />
        </button>
      </form>
    </section>
  );
}
