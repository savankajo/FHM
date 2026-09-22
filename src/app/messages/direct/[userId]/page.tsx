import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { canDirectMessage } from '@/lib/friendship';
import DirectRoom from './direct-room';
import ConversationShell from '../../conversation-shell';

export const dynamic = 'force-dynamic';

export default async function DirectMessagePage({ params }: { params: Promise<{ userId: string }> }) {
  const session = await getSession(); if (!session) redirect('/login');
  const { userId } = await params;
  const friend = await prisma.user.findFirst({ where: { id: userId, accountStatus: 'ACTIVE' }, select: { id: true, name: true } });
  if (!friend || !await canDirectMessage(session.userId, userId)) redirect('/messages');
  return <ConversationShell title={friend.name} subtitle="Private conversation · Friends only" avatar={friend.name}><DirectRoom userId={session.userId} otherUserId={friend.id} /></ConversationShell>;
}
