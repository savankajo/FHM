'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import LazyArtwork from '@/components/media/lazy-artwork';
import type { HomeFeed } from '@/lib/home-feed';

const HomeFeedContext = createContext<HomeFeed | null>(null);

// Starts from the ready-made public feed, then swaps in what this person may see.
export function HomeFeedProvider({ initial, children }: { initial: HomeFeed; children: React.ReactNode }) {
  const [feed, setFeed] = useState(initial);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/home', { cache: 'no-store', signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (data) setFeed(data); })
      .catch(() => { /* Keep the public feed when offline. */ });
    return () => controller.abort();
  }, []);

  return <HomeFeedContext.Provider value={feed}>{children}</HomeFeedContext.Provider>;
}

export function HomeAdminLink() {
  const feed = useContext(HomeFeedContext);
  return feed?.adminLabel ? <Link href="/admin" className="admin-badge">{feed.adminLabel}</Link> : null;
}

export function HomeFeedSections() {
  const feed = useContext(HomeFeedContext);
  if (!feed) return null;
  const { nextEvent, uploads } = feed;

  return (
    <>
      {nextEvent && (
        <section className="next-event-strip" aria-labelledby="next-event-title">
          <div className="next-event-date">
            <span>{nextEvent.month}</span>
            <strong>{nextEvent.day}</strong>
          </div>
          <div className="next-event-copy">
            <span className="visit-strip-kicker">Next up</span>
            <h2 id="next-event-title" className="next-event-title">{nextEvent.title}</h2>
            <p className="next-event-meta">
              {nextEvent.when}
              {nextEvent.location ? ` · ${nextEvent.location}` : ''}
            </p>
          </div>
          <Link href={`/events/${nextEvent.id}`} className="next-event-link" aria-label={`View ${nextEvent.title}`}>
            <span>Details</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </section>
      )}

      {/* ── Recently Uploaded ────────────────────────────── */}
      <section className="recent-section">
        <div className="section-header">
          <span className="section-title">Recently Uploaded</span>
          <Link href="/sermons-and-podcasts" className="section-link">
            <span>See all</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>

        {uploads.length > 0 ? (
          <div className="recent-scroll-wrap">
            {uploads.map(item => (
              <Link href={item.url} key={item.url} className="recent-card">
                <div
                  className="recent-card-thumb"
                  style={item.thumbnailUrl ? undefined : {
                    background: item.type === 'sermon'
                      ? 'linear-gradient(135deg, #3a1a08, #C7511F)'
                      : 'linear-gradient(135deg, #1a0830, #7c3aed)'
                  }}
                >
                  {item.thumbnailUrl && <LazyArtwork src={item.thumbnailUrl} />}
                  {!item.thumbnailUrl && (
                    <span className="recent-card-thumb-icon">
                      {item.type === 'sermon' ? '🎥' : '🎧'}
                    </span>
                  )}
                  <div className="recent-card-play">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5,3 19,12 5,21" />
                    </svg>
                  </div>
                </div>
                <div className="recent-card-info">
                  <div className="recent-card-title">{item.title}</div>
                  <div className="recent-card-meta">{item.speaker}</div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state" style={{ padding: '32px 20px' }}>
            <div className="empty-state-icon">🎵</div>
            <p>No recent uploads yet.<br />Check back soon!</p>
          </div>
        )}
      </section>
    </>
  );
}
