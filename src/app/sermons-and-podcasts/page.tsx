import './library.css';
import LiveService from '@/components/home/live-service';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { getPodcastSeason, getSermonCollection } from '@/lib/media-metadata';
import { canSeeAudience } from '@/lib/audience';

export const dynamic = 'force-dynamic';

import MediaPageClient from './media-client';

export default async function SermonsAndPodcastsPage() {
    const session = await getSession();
    const isAdmin = session?.role === 'ADMIN';
    const [teams, sermonRows, podcastRows, articleRows] = await Promise.all([
        session ? prisma.team.findMany({ where: { members: { some: { id: session.userId } } }, select: { id: true } }) : [],
        prisma.sermon.findMany({
            select: { id: true, title: true, date: true, speaker: true, thumbnailUrl: true, notes: true, audienceTeamIds: true },
            orderBy: { date: 'desc' },
        }),
        prisma.podcastEpisode.findMany({
            select: { id: true, title: true, publishedAt: true, thumbnailUrl: true, description: true, audienceTeamIds: true },
            orderBy: { publishedAt: 'desc' }, take: 300,
        }),
        prisma.article.findMany({
            select: { id: true, title: true, publishedAt: true, author: true, summary: true, imageUrl: true, audienceTeamIds: true },
            orderBy: { publishedAt: 'desc' }, take: 300,
        }),
    ]);
    const teamIds = teams.map(team => team.id);
    const visible = (item: { audienceTeamIds: unknown }) => canSeeAudience(item.audienceTeamIds, teamIds, isAdmin);
    const sermons = sermonRows.filter(visible).map(({ notes, ...item }) => ({ ...item, collection: getSermonCollection(notes) }));
    const podcasts = podcastRows.filter(visible).map(({ description, ...item }) => ({ ...item, season: getPodcastSeason(description) }));
    const articles = articleRows.filter(visible);

    return (
        <div className="media-page library-view">
            {/* Page Header */}
            <div className="page-header">
                <h1 className="page-title">Media</h1>
                {isAdmin && (
                    <Link href="/admin" className="admin-badge">Admin</Link>
                )}
            </div>

            {/* Live Banner */}
            <LiveService media />

            {/* Tab-based content */}
            <MediaPageClient
                sermons={sermons}
                podcasts={podcasts}
                articles={articles}
                isAdmin={isAdmin}
            />
        </div>
    );
}
