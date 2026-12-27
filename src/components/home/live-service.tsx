"use client";

import { useEffect, useState, type MouseEvent } from 'react';

type Live = { url: string; deadline: number };

export default function LiveService({ media = false }: { media?: boolean }) {
    const [live, setLive] = useState<Live | null>(null);

    useEffect(() => {
        let controller: AbortController | undefined;
        let expiry: ReturnType<typeof setTimeout>;
        async function refresh() {
            controller?.abort();
            if (document.hidden) {
                setLive(null);
                return;
            }
            controller = new AbortController();
            const { signal } = controller;
            // Use the server's remaining duration even if the phone clock is inaccurate.
            const started = Date.now();
            try {
                const response = await fetch('/api/live', { signal, cache: 'no-store' });
                const data = response.ok ? await response.json() : null;
                if (signal.aborted) return;
                clearTimeout(expiry);
                const deadline = started + (data?.remainingMs ?? 0);
                const remaining = deadline - Date.now();
                if (!data || remaining <= 0) {
                    setLive(null);
                    return;
                }
                setLive({ url: data.url, deadline });
                if (remaining <= 2147483647) expiry = setTimeout(() => setLive(null), remaining);
            } catch {
                if (!signal.aborted) setLive(null);
            }
        }

        refresh();
        const poll = setInterval(refresh, 60_000);
        document.addEventListener('visibilitychange', refresh);
        window.addEventListener('pageshow', refresh);
        return () => {
            controller?.abort();
            clearInterval(poll);
            clearTimeout(expiry);
            document.removeEventListener('visibilitychange', refresh);
            window.removeEventListener('pageshow', refresh);
        };
    }, []);

    const linkProps = {
        href: live?.url,
        target: '_blank',
        rel: 'noopener noreferrer',
        onClick(event: MouseEvent<HTMLAnchorElement>) {
            if (!live || Date.now() >= live.deadline) {
                event.preventDefault();
                setLive(null);
            }
        },
    };

    if (media) {
        if (!live) return null;
        return (
            <div className="live-banner">
                <div className="live-banner-left">
                    <span className="live-pulse-dot" />
                    <div className="live-banner-text">
                        <h3>We are Live!</h3>
                        <p>Join our live service happening now</p>
                    </div>
                </div>
                <a {...linkProps} className="live-banner-btn">
                    Watch ↗
                </a>
            </div>
        );
    }

    return (
      <div className="hero-card-wrap">
        <div className="hero-card">
          <div className="hero-card-bg" />
          <div className="hero-card-overlay" />
          <div className="hero-card-content">
            <div className="hero-card-text">
              {live && <div className="hero-live-badge">
                <span className="hero-live-dot" />
                Live Service
              </div>}
              <div className="hero-card-title">{live ? 'Join us online' : 'Weekly service'}</div>
              <div className="hero-card-subtitle">Saturday 1:00 PM</div>
            </div>

            {live && (
              <a {...linkProps} className="hero-join-btn">
                Join Now
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17L17 7M17 7H7M17 7v10" />
                </svg>
              </a>
            )}
          </div>
        </div>
      </div>
    );
}
