import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
    const link = await prisma.liveLink.findFirst({
        where: { expiresAt: { gt: new Date() } },
        orderBy: { createdAt: 'desc' },
        select: { url: true, expiresAt: true },
    });
    const remainingMs = link ? link.expiresAt.getTime() - Date.now() : 0;
    const active = link && remainingMs > 0 && /^https?:\/\//i.test(link.url) && URL.canParse(link.url);
    return Response.json(active ? { url: link.url, remainingMs } : null, {
        headers: { 'Cache-Control': 'no-store' },
    });
}
