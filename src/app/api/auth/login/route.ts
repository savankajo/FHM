import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword, createSessionToken, setSessionCookie } from '@/lib/auth';
import { CURRENT_TERMS_VERSION } from '@/lib/terms';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        let { email, password, termsAccepted, termsVersion } = body;
        if (email) email = email.toLowerCase();

        if (!email || !password) {
            return NextResponse.json(
                { error: 'Missing email or password' },
                { status: 400 }
            );
        }
        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Invalid credentials' },
                { status: 401 }
            );
        }

        const isValid = await verifyPassword(password, user.password);

        if (!isValid) {
            return NextResponse.json(
                { error: 'Invalid credentials' },
                { status: 401 }
            );
        }

        if (user.accountStatus === 'BANNED') {
            return NextResponse.json({ error: 'This account is no longer permitted to access FHM Church.' }, { status: 403 });
        }
        if (user.accountStatus === 'SUSPENDED' && (!user.suspendedUntil || user.suspendedUntil > new Date())) {
            return NextResponse.json({ error: 'This account is temporarily suspended. Contact support if you need help.' }, { status: 403 });
        }

        if (user.termsAcceptedVersion !== CURRENT_TERMS_VERSION) {
            if (termsAccepted !== true || termsVersion !== CURRENT_TERMS_VERSION) {
                return NextResponse.json({ error: 'Please accept the current Terms of Use to sign in.', requiresTerms: true }, { status: 428 });
            }
            const acceptedAt = new Date();
            await prisma.$transaction([
                prisma.user.update({ where: { id: user.id }, data: { termsAcceptedVersion: CURRENT_TERMS_VERSION, termsAcceptedAt: acceptedAt } }),
                prisma.termsAcceptance.upsert({
                    where: { userId_version: { userId: user.id, version: CURRENT_TERMS_VERSION } },
                    update: { acceptedAt, method: 'pre_auth_login' },
                    create: { userId: user.id, version: CURRENT_TERMS_VERSION, acceptedAt, method: 'pre_auth_login' },
                }),
            ]);
        }
        if (user.accountStatus === 'SUSPENDED') {
            await prisma.user.update({ where: { id: user.id }, data: { accountStatus: 'ACTIVE', suspendedUntil: null } });
        }

        const response = NextResponse.json({
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                termsAccepted: true,
                termsVersion: CURRENT_TERMS_VERSION,
            },
        });

        setSessionCookie(response, createSessionToken(user.id, user.role, user.password), request);
        return response;
    } catch (error) {
        console.error('Login error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
