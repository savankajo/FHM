import { getSession } from '@/lib/auth';
import { canSeeAudience } from '@/lib/audience';
import { getSermonCollection, getYoutubePlaylistId, getYoutubePlaylistName } from '@/lib/media-metadata';
import { prisma } from '@/lib/prisma';
import SaturdayBrowser from './browser';

export const dynamic = 'force-dynamic';

export default async function SaturdayPage() {
    const session = await getSession();
    const [teams, rows] = await Promise.all([
        session ? prisma.team.findMany({ where: { members: { some: { id: session.userId } } }, select: { id: true } }) : [],
        prisma.sermon.findMany({
            select: {
                id: true, title: true, date: true, notes: true, audienceTeamIds: true,
                thumbnailUrl: true, videoId: true, videoUrl: true, videoProvider: true,
            },
            orderBy: [{ date: 'desc' }, { id: 'asc' }],
        }),
    ]);
    const teamIds = teams.map(team => team.id);
    const videos = rows
        .filter(row => getSermonCollection(row.notes) === 'saturday' &&
            canSeeAudience(row.audienceTeamIds, teamIds, session?.role === 'ADMIN'))
        .map(row => {
            const id = row.videoProvider === 'YOUTUBE' && row.videoId ||
                row.videoUrl?.match(/^https?:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})(?:[?&#/]|$)/i)?.[1];
            return {
                id: row.id, title: row.title, date: row.date.toLocaleDateString('en-US', { timeZone: 'UTC' }),
                playlist: getYoutubePlaylistId(row.notes).trim(),
                name: getYoutubePlaylistName(row.notes).trim(),
                image: row.thumbnailUrl || (id && /^[\w-]{11}$/.test(id) ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : null),
            };
        });
    return <SaturdayBrowser videos={videos} />;
}
