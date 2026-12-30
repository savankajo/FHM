'use client';

import { LoadingLines } from '@/components/ui/loading-lines';
import { PendingMessage } from '@/components/pending-message';
import { useMessageHistory } from '@/components/use-message-history';
import { useRoomPoll } from '@/components/use-room-poll';
import { FormEvent, useCallback, useState } from 'react';

type Message = { id: string; text: string; userId: string; createdAt: string; user: { name: string } };

export default function DirectRoom({ userId, otherUserId }: { userId: string; otherUserId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [hasOlder, setHasOlder] = useState(false);
  const { area, onScroll, shown, resetHistory } = useMessageHistory(
    `/api/direct/${otherUserId}`,
    messages,
    hasOlder
  );
  const [sendError, setSendError] = useState('');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const read = useCallback(
    async (signal: AbortSignal) => {
      try {
        const response = await fetch(`/api/direct/${otherUserId}`, { signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load messages.');
        if (signal.aborted) return;
        setHasOlder(Boolean(data.hasOlder));
        setMessages((current) =>
          JSON.stringify(current) === JSON.stringify(data.messages) ? current : data.messages
        );
        setError('');
      } catch (reason) {
        if (!signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load messages.');
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    },
    [otherUserId]
  );
  const { cancel } = useRoomPoll(read, 4000, sending);
  async function send(event: FormEvent) {
    event.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setSendError('');
    try {
      const response = await fetch(`/api/direct/${otherUserId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not send message.');
      resetHistory();
      cancel();
      setText('');
      setMessages((current) =>
        current.some((item) => item.id === data.message.id) ? current : [...current, data.message]
      );
    } catch (reason) {
      setSendError(reason instanceof Error ? reason.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  }
  return (
    <div className="chat-room direct-room">
      <div className="messages-area" ref={area} onScroll={onScroll} style={{ overflowAnchor: 'none' }}>
        {loading && <LoadingLines label="Loading messages" />}
        {!loading && !sending && !messages.length && (
          <div className="chat-welcome">
            <div className="chat-welcome-icon">✦</div>
            <h2>Start the conversation</h2>
            <p>You are friends, so you can message privately here.</p>
          </div>
        )}
        {shown.map((message, index) => {
          const isMine = message.userId === userId;
          const showSender = index === 0 || shown[index - 1].userId !== message.userId;
          return (
            <div className={`message-row ${isMine ? 'mine' : 'theirs'}`} key={message.id}>
              {!isMine && showSender && (
                <span className="sender-name">
                  <span className="sender-avatar">{message.user.name.slice(0, 1).toUpperCase()}</span>
                  {message.user.name}
                </span>
              )}
              <div className={`bubble ${isMine ? 'bubble-mine' : 'bubble-theirs'}`}>{message.text}</div>
              <span className="timestamp">
                {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                {isMine && ' · Sent'}
              </span>
            </div>
          );
        })}
        {sending && <PendingMessage text={text.trim()} />}
      </div>
      {(sendError || error) && (
        <p className="composer-error" role="alert">
          {sendError || error}
        </p>
      )}
      <form className="input-area" onSubmit={send}>
        <input
          className="chat-input"
          aria-label="Message"
          maxLength={1000}
          value={sending ? '' : text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type a message…"
          disabled={sending}
        />
        <button
          className="chat-send"
          type="submit"
          disabled={!text.trim() || sending}
          aria-label={sending ? 'Sending message' : 'Send message'}
        >
          {sending ? (
            '…'
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m22 2-7 20-4-9-9-4 20-7Zm-11 11 11-11" />
            </svg>
          )}
        </button>
      </form>
    </div>
  );
}
