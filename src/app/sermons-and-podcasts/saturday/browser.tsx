'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';

type Video = { id: string; title: string; date: string; playlist: string; name: string; image: string | null };
const root = '/sermons-and-podcasts/saturday';
const allTitle = 'All Saturday Sermons';

function groupVideos(videos: Video[]) {
    const groups = new Map<string, { title: string; videos: Video[] }>();
    if (videos.length) groups.set('all', { title: allTitle, videos });
    for (const video of videos) {
        if (!video.playlist || video.playlist === 'all' || video.name === allTitle) continue;
        const group = groups.get(video.playlist) ?? { title: video.name, videos: [] };
        group.videos.push(video);
        groups.set(video.playlist, group);
    }
    return groups;
}

function Thumbnail({ image }: { image: string | null }) {
    const [failed, setFailed] = useState(false);
    return (
        <span style={{ flex: '0 0 clamp(88px, 30vw, 152px)', aspectRatio: '16 / 9', overflow: 'hidden',
            borderRadius: 10, background: 'var(--bg-secondary)', display: 'grid', placeItems: 'center' }}>
            {image && !failed
                ? <Image width={320} height={180} src={image} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', minHeight: 0 }} />
                : <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8Z" /></svg>}
        </span>
    );
}

// Both routes share this data. Keep real links for deep links and new tabs.
function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.pushState(null, '', event.currentTarget.href);
    window.scrollTo(0, 0);
}

function searchKey(text: string) {
    return text.trim().toLowerCase().normalize('NFKD').replace(/[\p{M}ـ]/gu, '');
}

export default function SaturdayBrowser({ videos }: { videos: Video[] }) {
    const groups = useMemo(() => groupVideos(videos), [videos]);
    const path = usePathname();
    const initial = useSearchParams().get('q') || '';
    const id = path.slice(root.length + 1).replace(/\/$/, '');
    const active = id ? Array.from(groups.keys()).find(key => encodeURIComponent(key) === id) : undefined;
    const group = active ? groups.get(active) : undefined;
    return <Listing key={path + '?' + initial} initial={initial} detail={!!id}
        title={id ? group?.title || 'Playlist unavailable' : 'Saturday Sermon'}
        rows={id ? (group?.videos || []).map(video => ({
            id: video.id, title: video.title, meta: video.date, image: video.image,
        })) : Array.from(groups, ([key, entry]) => ({
            id: key, title: entry.title, meta: entry.videos.length + (entry.videos.length === 1 ? ' video' : ' videos'),
            image: entry.videos.find(video => video.image)?.image || null,
        }))} />;
}

type Row = { id: string; title: string; meta: string; image: string | null };

function Listing({ title, rows, initial, detail }: { title: string; rows: Row[]; initial: string; detail: boolean }) {
    const [query, setQuery] = useState(initial);
    const [limit, setLimit] = useState(24);
    const sentinel = useRef<HTMLDivElement>(null);
    const term = searchKey(query);
    const matches = term ? rows.filter(row => searchKey(row.title).includes(term)) : rows;
    const hasMore = matches.length > limit;
    useEffect(() => {
        if (!hasMore || !sentinel.current) return;
        if (!('IntersectionObserver' in window)) {
            setLimit(matches.length);
            return;
        }
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) setLimit(count => count + 24);
        }, { rootMargin: '500px' });
        observer.observe(sentinel.current);
        return () => observer.disconnect();
    }, [hasMore, limit, matches.length]);
    const label = detail ? 'videos' : 'playlists';
    return (
        <div className="media-page">
            <header className="page-header">
                <Link href={detail ? root : '/sermons-and-podcasts'} onClick={detail ? navigate : undefined}
                    className="page-back-btn" aria-label={detail ? 'Back to Saturday Sermon playlists' : 'Back to Media'}>
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M15 18l-6-6 6-6" />
                    </svg>
                </Link>
                <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                    <h1 className="page-title" dir="auto">{title}</h1>
                    <p className="page-kicker">{detail ? matches.length + ' YouTube video' + (matches.length === 1 ? '' : 's') : 'YouTube playlists'}</p>
                </div>
            </header>
            <div className="media-search-wrap">
                <input className="media-search-input" type="search" value={query} onChange={e => { setQuery(e.target.value); setLimit(24); }}
                    placeholder={'Search ' + label} aria-label={'Search ' + label} />
            </div>
            <div className="media-list">
                {matches.slice(0, limit).map(row => (
                    <Link key={row.id} prefetch={false} onClick={detail ? undefined : navigate}
                        href={(detail ? '/sermons/' : root + '/') + encodeURIComponent(row.id)} className="media-list-card">
                        <Thumbnail image={row.image} />
                        <div className="media-list-info">
                            <div className="media-list-title media-list-title-wrap" dir="auto">{row.title}</div>
                            <div className="media-list-meta">{row.meta}</div>
                        </div>
                        <span className="media-list-arrow" aria-hidden="true">›</span>
                    </Link>
                ))}
            </div>
            {hasMore && <div ref={sentinel} aria-hidden="true" />}
            {!matches.length && <div className="empty-state media-empty-state">
                <h2>No {label} found</h2>
                {term && <p>Try another English or Arabic search term.</p>}
            </div>}
        </div>
    );
}
