import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { getUgcAccess, moderateAndRecordText } from '@/lib/safety-service';
import { CHAT_PREFIX, ChatPoll, resolveChatInput, serializeChatPayload } from '@/lib/chat-message';
import { notifyTeamMessage } from '@/lib/notifications';

async function canAccessTeam(teamId: string, userId: string, role: string) {
  if (role === 'ADMIN') return true;
  return Boolean(await prisma.team.findFirst({ where: { id: teamId, members: { some: { id: userId } } }, select: { id: true } }));
}

async function validateAndModerateMessage(input: { text?: unknown; payload?: unknown }, userId: string) {
  const resolved = resolveChatInput(input);
  if (resolved.kind === 'empty') return { valid: false as const, error: 'Type a message or create a poll.' };
  if (resolved.kind === 'text') {
    const cleanText = resolved.text;
    if (cleanText.length > 1000) return { valid: false as const, error: 'Messages must be 1,000 characters or fewer.' };
    const result = await moderateAndRecordText({ text: cleanText, surface: 'team_chat_text', userId });
    if (!result.allowed) return { valid: false as const, error: 'This message does not meet our Community Guidelines. Please revise it before posting.' };
    return { valid: true as const, text: cleanText, contentType: 'TEXT' as const, moderationStatus: 'PUBLISHED' as const };
  }

  try {
    const payload = resolved.payload;
    if (payload.kind === 'voice') return { valid: false as const, error: 'Voice messages are not available.' };
    if (payload.kind !== 'poll' || typeof payload.question !== 'string' || !Array.isArray(payload.options)) throw new Error('Invalid rich message');
    const question = payload.question.trim();
    if (!question || question.length > 160 || payload.options.length < 2 || payload.options.length > 6) throw new Error('Invalid poll');
    const options = payload.options.map(option => ({ id: String(option.id || ''), label: String(option.label || '').trim(), voterIds: [] as string[] }));
    if (options.some(option => !option.id || !option.label || option.label.length > 80)) throw new Error('Invalid poll');
    for (const value of [question, ...options.map(option => option.label)]) {
      const result = await moderateAndRecordText({ text: value, surface: 'team_chat_poll', userId });
      if (!result.allowed) return { valid: false as const, error: 'This poll does not meet our Community Guidelines. Please revise it before posting.' };
    }
    return { valid: true as const, text: serializeChatPayload({ kind: 'poll', question, options }), contentType: 'POLL' as const, moderationStatus: 'PUBLISHED' as const };
  } catch {
    return { valid: false as const, error: 'This message format is not supported.' };
  }
}

export async function GET(_request: Request, { params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const access = await getUgcAccess(session.userId);
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });
  if (!await canAccessTeam(teamId, session.userId, session.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const blocks = await prisma.userBlock.findMany({ where: { blockerId: session.userId }, select: { blockedId: true } });
  const query = new URL(_request.url).searchParams;
  const before = query.get('before');
  const beforeId = query.get('beforeId');
  const date = new Date(before || '');
  if (before !== null && (!beforeId || !Number.isFinite(date.getTime()))) {
    return NextResponse.json({ error: 'Invalid message cursor' }, { status: 400 });
  }
  const older = before && beforeId ? {
    AND: [{ OR: [{ createdAt: { lt: date } }, { createdAt: date, id: { lt: beforeId } }] }],
  } : {};
  const messages = await prisma.chatMessage.findMany({
    where: {
      ...older,
      teamId,
      expiresAt: { gt: new Date() },
      contentType: { not: 'VOICE' },
      userId: { notIn: blocks.map(block => block.blockedId) },
      OR: [{ moderationStatus: 'PUBLISHED' }, { moderationStatus: 'PENDING', userId: session.userId }],
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: { id: true, text: true, userId: true, createdAt: true, contentType: true, moderationStatus: true, user: { select: { id: true, name: true } } },
    take: 51,
  });
  const hasOlder = messages.length > 50;
  if (hasOlder) messages.pop();
  messages.reverse();
  return NextResponse.json({ messages, hasOlder });
}

export async function POST(request: Request, { params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const access = await getUgcAccess(session.userId);
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });
  if (!await canAccessTeam(teamId, session.userId, session.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const body = await request.json();
    const validated = await validateAndModerateMessage(body, session.userId);
    if (!validated.valid) return NextResponse.json({ error: validated.error }, { status: 422 });
    const message = await prisma.$transaction(async tx => {
      const created = await tx.chatMessage.create({
        data: {
          text: validated.text,
          teamId,
          userId: session.userId,
          contentType: validated.contentType,
          moderationStatus: validated.moderationStatus,
          moderationReason: null,
          expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
        },
        include: { user: { select: { id: true, name: true } }, team: { select: { name: true } } },
      });
      return created;
    });
    try {
      await notifyTeamMessage({
        messageId: message.id,
        teamId,
        teamName: message.team.name,
        senderId: session.userId,
        senderName: message.user.name,
        text: message.text,
      });
    } catch (notificationError) {
      console.error('Message notification failed:', notificationError);
    }
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error('Chat moderation failed closed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Safety review is temporarily unavailable. Your message was not posted. Please try again later.' }, { status: 503 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const access = await getUgcAccess(session.userId);
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });
  if (!await canAccessTeam(teamId, session.userId, session.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { messageId, optionId } = await request.json();
  const message = await prisma.chatMessage.findFirst({ where: { id: messageId, teamId, expiresAt: { gt: new Date() }, moderationStatus: 'PUBLISHED', contentType: 'POLL' } });
  if (!message?.text.startsWith(CHAT_PREFIX)) return NextResponse.json({ error: 'Poll not found' }, { status: 404 });
  try {
    const poll = JSON.parse(message.text.slice(CHAT_PREFIX.length)) as ChatPoll;
    if (poll.kind !== 'poll' || !poll.options.some(option => option.id === optionId)) throw new Error('Invalid poll');
    poll.options = poll.options.map(option => ({ ...option, voterIds: option.voterIds.filter(id => id !== session.userId) }));
    poll.options.find(option => option.id === optionId)!.voterIds.push(session.userId);
    const updated = await prisma.chatMessage.update({ where: { id: message.id }, data: { text: serializeChatPayload(poll) }, include: { user: { select: { id: true, name: true } } } });
    return NextResponse.json({ message: updated });
  } catch {
    return NextResponse.json({ error: 'Invalid poll' }, { status: 400 });
  }
}
