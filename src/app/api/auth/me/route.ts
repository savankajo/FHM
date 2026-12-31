import { NextResponse } from 'next/server';
import { createSessionToken, getSession, setSessionCookie } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { CURRENT_TERMS_VERSION } from '@/lib/terms';

export async function GET(request: Request) {
    const session = await getSession();

    if (!session) {
        return NextResponse.json({ user: null });
    }

    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: {
            id: true,
            email: true,
            name: true,
            role: true,
            phone: true,
            termsAcceptedVersion: true,
            termsAcceptedAt: true,
            password: true,
        },
    });
    if (!user) return NextResponse.json({ user: null });

    const { password, ...profile } = user;
    const response = NextResponse.json({ user: { ...profile, termsAccepted: user.termsAcceptedVersion === CURRENT_TERMS_VERSION, termsVersion: CURRENT_TERMS_VERSION } });
    setSessionCookie(response, createSessionToken(user.id, user.role, password), request);
    return response;
}
