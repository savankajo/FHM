import { NextResponse } from 'next/server';
import { getSession, destroySession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function DELETE() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await prisma.$transaction(async tx => {
    // Events require a creator. Hand them to another admin so the church calendar survives.
    const heir = await tx.user.findFirst({
      where: { role: 'ADMIN', accountStatus: 'ACTIVE', id: { not: session.userId } },
      orderBy: { createdAt: 'asc' }, select: { id: true },
    });
    const owned = { createdByUserId: session.userId };
    if (heir) await tx.event.updateMany({ where: owned, data: { createdByUserId: heir.id } });
    else await tx.event.deleteMany({ where: owned });
    await tx.user.delete({ where: { id: session.userId } });
  });
  await destroySession();
  return NextResponse.json({ success: true });
}
