import { prisma } from '@/lib/prisma';
import { getUserPermissions } from '@/lib/permissions';
import { canSeeAudience } from '@/lib/audience';
import { CHURCH_ZONE, eventStart } from '@/lib/calendar';

export type HomeFeed = {
  adminLabel: 'Admin' | 'Manage' | null;
  nextEvent: { id: string; title: string; location: string | null; month: string; day: string; when: string } | null;
  uploads: { type: 'sermon' | 'podcast'; url: string; title: string; speaker: string | null; thumbnailUrl: string | null }[];
};

export const EMPTY_HOME_FEED: HomeFeed = { adminLabel: null, nextEvent: null, uploads: [] };

const churchTime = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: CHURCH_ZONE }).format(date);

/** Pass null for the public feed that everyone may see. */
export async function getHomeFeed(session: { userId: string; role: string } | null): Promise<HomeFeed> {
  const isAdmin = session?.role === 'ADMIN';
  const [{ canOpenAdmin }, teams, nextEvent, sermons, podcasts] = await Promise.all([
    getUserPermissions(session?.userId, session?.role),
    session ? prisma.team.findMany({
      where: { members: { some: { id: session.userId } } },
      select: { id: true }
    }) : Promise.resolve([]),
    prisma.event.findFirst({
      where: {
        startTime: { gte: new Date() },
        ...(isAdmin ? {} : {
          OR: [
            { visibility: 'PUBLIC' as const },
            { teamScope: null },
            ...(session ? [
              { teams: { some: { members: { some: { id: session.userId } } } } },
              { invitations: { some: { userId: session.userId } } }
            ] : [])
          ]
        })
      },
      orderBy: { startTime: 'asc' },
      select: { id: true, title: true, startTime: true, location: true, locations: true }
    }),
    prisma.sermon.findMany({
      orderBy: { date: 'desc' },
      take: 20,
      select: { id: true, title: true, speaker: true, date: true, thumbnailUrl: true, audienceTeamIds: true }
    }),
    prisma.podcastEpisode.findMany({
      orderBy: { publishedAt: 'desc' },
      take: 20,
      select: { id: true, title: true, publishedAt: true, thumbnailUrl: true, audienceTeamIds: true }
    }),
  ]);

  const teamIds = teams.map(team => team.id);
  const start = nextEvent && eventStart(nextEvent);
  const uploads = [
    ...sermons.filter(item => canSeeAudience(item.audienceTeamIds, teamIds, isAdmin)).slice(0, 2).map(item => ({
      at: +item.date, type: 'sermon' as const, url: `/sermons/${item.id}`, title: item.title, speaker: item.speaker, thumbnailUrl: item.thumbnailUrl
    })),
    ...podcasts.filter(item => canSeeAudience(item.audienceTeamIds, teamIds, isAdmin)).slice(0, 1).map(item => ({
      at: +item.publishedAt, type: 'podcast' as const, url: `/podcasts/${item.id}`, title: item.title, speaker: 'Podcast', thumbnailUrl: item.thumbnailUrl
    })),
  ].sort((a, b) => b.at - a.at);

  return {
    adminLabel: canOpenAdmin ? (isAdmin ? 'Admin' : 'Manage') : null,
    nextEvent: nextEvent && start ? {
      id: nextEvent.id,
      title: nextEvent.title,
      location: nextEvent.location,
      month: churchTime(start, { month: 'short' }),
      day: churchTime(start, { day: 'numeric' }),
      when: churchTime(start, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }),
    } : null,
    uploads: uploads.map(({ at: _at, ...item }) => item),
  };
}
