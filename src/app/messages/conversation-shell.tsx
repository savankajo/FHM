'use client';

import { ReactNode } from 'react';
import { useRouter } from 'next/navigation';

type ConversationShellProps = { title: string; subtitle: string; avatar?: string; children: ReactNode };

/** Shared, bounded conversation viewport for direct and team messages. */
export default function ConversationShell({ title, subtitle, avatar, children }: ConversationShellProps) {
  const router = useRouter();
  return <main className="conversation-shell">
    <header className="conversation-header">
      <button type="button" className="conversation-back" onClick={() => router.replace('/messages')} aria-label="Back to Messages">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7" /></svg>
      </button>
      {avatar && <span className="conversation-avatar" aria-hidden="true">{avatar.slice(0, 1).toUpperCase()}</span>}
      <div className="conversation-title"><h1>{title}</h1><p>{subtitle}</p></div>
    </header>
    {children}
  </main>;
}
