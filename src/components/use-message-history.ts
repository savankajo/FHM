'use client';

import { reconcileHistory } from '@/lib/chat-message';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

type Row = { id: string; createdAt: string };

// Keep history local to the active room. Polls continue to replace the live tail.
export function useMessageHistory<T extends Row>(url: string, latest: T[], hasOlder: boolean) {
    const area = useRef<HTMLDivElement>(null);
    const [older, setOlder] = useState<T[]>([]);
    const [done, setDone] = useState(false);
    const request = useRef<AbortController | null>(null);
    const anchor = useRef<number | null>(null);
    const atBottom = useRef(true);
    const previous = useRef(latest);
    const shown = older.length ? [...older, ...latest] : latest;

    function resetHistory() {
        request.current?.abort();
        request.current = null;
        setOlder([]);
        setDone(false);
        atBottom.current = true;
    }

    useEffect(() => {
        const resetOnHide = () => { if (document.hidden) resetHistory(); };
        document.addEventListener('visibilitychange', resetOnHide);
        return () => {
            request.current?.abort();
            document.removeEventListener('visibilitychange', resetOnHide);
        };
    }, [url]);

    useLayoutEffect(() => {
        const last = previous.current;
        previous.current = latest;
        if (last !== latest && !atBottom.current && hasOlder) {
            setOlder(history => reconcileHistory(history, last, latest));
        } else if (!hasOlder && older.length) {
            resetHistory();
        }
        const node = area.current;
        if (!node) return;
        if (anchor.current !== null) {
            node.scrollTop = node.scrollHeight - anchor.current;
            anchor.current = null;
        } else if (atBottom.current) node.scrollTop = node.scrollHeight;
    }, [older, latest, hasOlder]);

    async function onScroll() {
        const node = area.current;
        if (!node) return;
        atBottom.current = node.scrollHeight - node.scrollTop - node.clientHeight < 36;
        if (atBottom.current && older.length) {
            resetHistory();
            return;
        }
        const first = shown[0];
        if (!first || node.scrollTop > 40 || request.current || done || !hasOlder) return;
        const controller = new AbortController();
        request.current = controller;
        const cursor = new URLSearchParams({ before: first.createdAt, beforeId: first.id });
        try {
            const response = await fetch(url + '?' + cursor, { signal: controller.signal });
            if (!response.ok) return;
            const data = await response.json();
            if (controller.signal.aborted || node.scrollTop > 40) return;
            setDone(!data.hasOlder);
            anchor.current = node.scrollHeight - node.scrollTop;
            setOlder(previous => [...data.messages, ...previous]);
        } catch {
            // Keep the current messages usable. Scrolling back to the top retries.
        } finally {
            if (request.current === controller) request.current = null;
        }
    }

    return { area, onScroll, shown, resetHistory };
}
