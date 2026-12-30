'use client';

import { useCallback, useEffect, useRef } from 'react';

// Timer ticks never race an active read. User actions supersede stale reads.
export function useRoomPoll(read: (signal: AbortSignal, showError: boolean) => Promise<void>, interval: number) {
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
        void refresh(true);
        const timer = window.setInterval(() => {
            if (!active.current) void refresh();
        }, interval);
        return () => {
            clearInterval(timer);
            cancel();
        };
    }, [refresh, interval, cancel]);
    return { refresh, cancel };
}
