import LiveService from '@/components/home/live-service';
import Link from 'next/link';
import Image from 'next/image';
import { prisma } from '@/lib/prisma';
import VerseOfTheDayCard from '@/components/home/verse-of-day';
import PastorSection from '@/components/home/pastor-section';
import { HomeAdminLink, HomeFeedProvider, HomeFeedSections } from '@/components/home/home-feed';
import { DEFAULT_PASTORS, PASTOR_PROFILE_IDS } from '@/data/pastors';
import { churchWallTime } from '@/lib/calendar';
import { EMPTY_HOME_FEED, getHomeFeed } from '@/lib/home-feed';

// The iPhone app opens on this page, so it is served ready-made from the CDN instead of being
// built per visit. It must stay the signed-out version: never read cookies or the session here.
// Anything personal comes from /api/home once the page is on screen.
export const dynamic = 'force-static';
export const revalidate = 60;

async function loadHome() {
  try {
    return await Promise.all([
      getHomeFeed(null),
      prisma.pastorProfile.findMany({
        where: { id: { in: [...PASTOR_PROFILE_IDS] } },
        orderBy: { sortOrder: 'asc' },
        take: 2,
        select: { id: true, name: true, role: true, initials: true, imageUrl: true, sortOrder: true }
      }),
    ] as const);
  } catch (error) {
    // A build may have no database. Live, throw instead so the last good page keeps being served.
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw error;
    return [EMPTY_HOME_FEED, []] as const;
  }
}

export default async function HomePage() {
  const [feed, pastorProfiles] = await loadHome();
  const pastors = pastorProfiles.length === 2 ? pastorProfiles : DEFAULT_PASTORS;

  return (
    <HomeFeedProvider initial={feed}>
    <div className="home-page-container">

      {/* ── Header ──────────────────────────────────────── */}
      <header className="home-header">
        <div className="home-logo-area">
          <Image
            src="/home-logo.webp"
            alt="Father's Heart Church Logo"
            className="home-logo-img"
            width={48}
            height={48}
            priority
          />
          <div>
            <div className="home-church-name">Father's Heart</div>
            <div className="home-church-sub">Church</div>
          </div>
        </div>

        <div className="home-header-actions">
          <HomeAdminLink />
          {/* Profile button — shows "Add Photo" prompt if logged in & no avatar */}
          <Link href="/profile" prefetch={false} className="home-avatar-btn" aria-label="Profile">
            <div className="home-avatar-circle">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
              </svg>
            </div>
          </Link>
        </div>
      </header>

      {/* ── Verse of the Day ─────────────────────────────── */}
      <VerseOfTheDayCard churchDay={churchWallTime(new Date()).slice(0, 10)} />

      <PastorSection pastors={pastors} />

      {/* ── Hero Card (Live Service) ─────────────────────── */}
      <LiveService />

      {/* ── Quick Actions ────────────────────────────────── */}
      <div className="quick-actions-grid">
        <Link href="/sermons-and-podcasts" className="action-item">
          <div className="action-icon-circle">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="3" />
              <polygon points="10,9 16,12 10,15" fill="currentColor" />
            </svg>
          </div>
          <span className="action-label">Media</span>
        </Link>

        <a
          href="https://maps.app.goo.gl/CK4iVbRy25KjZS8m9"
          target="_blank"
          rel="noopener noreferrer"
          className="action-item"
        >
          <div className="action-icon-circle">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </div>
          <span className="action-label">Location</span>
        </a>

        <Link href="/events" className="action-item">
          <div className="action-icon-circle">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="3" />
              <path d="M16 2v4M8 2v4M3 10h18" />
              <circle cx="8" cy="15" r="1" fill="currentColor" />
              <circle cx="12" cy="15" r="1" fill="currentColor" />
            </svg>
          </div>
          <span className="action-label">Events</span>
        </Link>

        <Link href="/bible" className="action-item">
          <div className="action-icon-circle">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              <path d="M8 6h8" />
              <path d="M8 10h6" />
            </svg>
          </div>
          <span className="action-label">Bible</span>
        </Link>
      </div>

      <section className="visit-strip" aria-label="Plan your visit">
        <div className="visit-strip-copy">
          <span className="visit-strip-kicker">Plan your visit</span>
          <h2 className="visit-strip-title">Join us this Saturday at 1:00 PM</h2>
          <p className="visit-strip-text">10167 148 Street, Surrey, BC</p>
        </div>
        <div className="visit-strip-actions">
          <a
            href="https://maps.app.goo.gl/CK4iVbRy25KjZS8m9"
            target="_blank"
            rel="noopener noreferrer"
            className="visit-strip-link"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            Directions
          </a>
          <Link href="/support" className="visit-strip-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" />
            </svg>
            Ask a question
          </Link>
        </div>
      </section>

      <HomeFeedSections />

      {/* Bottom padding for nav */}
      <div style={{ height: '24px' }} />
    </div>
    </HomeFeedProvider>
  );
}
