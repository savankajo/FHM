import { useLayoutEffect, useRef } from 'react';

export function PendingMessage({ text }: { text: string }) {
    const row = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => { row.current?.scrollIntoView({ block: 'nearest' }); }, []);
    return <div className="message-row mine" ref={row} role="status">
        <div className="bubble bubble-mine" dir="auto">{text}</div>
        <span className="timestamp">Sending…</span>
    </div>;
}
