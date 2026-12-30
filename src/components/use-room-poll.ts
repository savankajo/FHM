'use client';

import { useCallback, useEffect, useRef } from 'react';

// Timer ticks never race an active read. User actions supersede stale reads.
export function useRoomPoll(read: (signal: AbortSignal, showError: boolean) => Promise<void>, interval: number, paused: boolean) {
    const active = useRef<AbortController | null>(null);
    const cancel = useCallback(() => {
        active.current?.abort();
        active.current = null;
    }, []);
    const refresh = useCallback(async (showError = false) => {
        cancel();
        const controller = new AbortController();
        active.current = controller;
        try {
            await read(controller.signal, showError);
        } finally {
            if (active.current === controller) active.current = null;
        }
    }, [read, cancel]);

    useEffect(() => {
        if (paused) return;
        const resume = () => {
            if (document.hidden || !navigator.onLine) cancel();
            else if (!active.current) void refresh(true);
        };
        resume();
        document.addEventListener('visibilitychange', resume);
        window.addEventListener('online', resume);
        window.addEventListener('offline', resume);
        const timer = window.setInterval(() => {
            if (!document.hidden && navigator.onLine && !active.current) void refresh();
        }, interval);
        return () => {
            document.removeEventListener('visibilitychange', resume);
            window.removeEventListener('online', resume);
            window.removeEventListener('offline', resume);
            clearInterval(timer);
            cancel();
        };
    }, [refresh, interval, cancel, paused]);
    return { refresh, cancel };
}
