import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import ChatRoom from '@/app/chat/[teamId]/chat-room';
import ConversationShell from '../../conversation-shell';

export const dynamic = 'force-dynamic';

export default async function TeamMessagePage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  const session = await getSession();
  if (!session) redirect('/login');
  const team = await prisma.team.findFirst({ where: session.role === 'ADMIN' ? { id: teamId } : { id: teamId, members: { some: { id: session.userId } } }, select: { id: true, name: true } });
  if (!team) redirect('/messages');
  const currentUser = await prisma.user.findUnique({ where: { id: session.userId }, select: { name: true } });
  return <ConversationShell title={team.name} subtitle="Team conversation · Assigned members only"><ChatRoom teamId={team.id} userId={session.userId} userName={currentUser?.name || 'User'} /></ConversationShell>;
}
